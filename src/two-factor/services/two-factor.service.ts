import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { GetTwoFactorStatusDto } from '../dto/get-two-factor-status.dto';
import { TwoFactorRepo } from '../repos/two-factor.repo';
import { StartTwoFactorSetupDto } from '../dto/start-two-factor-setup.dto';
import { TwoFactorSetupSessionDto } from '../dto/two-factor-setup-session.dto';
import { TwoFactorStatusResponseDto } from '../dto/two-factor-status.response.dto';
import { StartTwoFactorSetupResponseDto } from '../dto/start-two-factor-setup.response.dto';
import { RedisService } from '../../redis/redis.service';
import { twoFactorRedisKeys } from '../constants/two-factor.redis';

import {
  generateTotpSetup,
  verifyTotp,
} from '../utils/two-factor-otpauth.util';
import {
  TWO_FACTOR_DEFAULT_SETUP_TTL_SECONDS,
  TWO_FACTOR_METHOD_TOTP,
} from '../constants/two-factor.constants';
import { randomUUID } from 'crypto';
import { generateQrCodeDataUrl } from '../utils/two-factor-qr.util';
import { ConfirmTwoFactorSetupDto } from '../dto/confirm-two-factor-setup.dto';
import { ConfirmTwoFactorSetupResponseDto } from '../dto/confirm-two-factor-setup.response.dto';
import { decryptText, encryptText } from '../utils/two-factor-crypto.util';
import {
  generateRecoveryCodes,
  hashRecoveryCode,
} from '../utils/two-factor-recovery.util';
import { VerifyTwoFactorDto } from '../dto/verify-two-factor.dto';
import { VerifyTwoFactorResponseDto } from '../dto/verify-two-factor.response.dto';
import { VerifyRecoveryCodeDto } from '../dto/verify-recovery-code.dto';
import { VerifyRecoveryCodeResponseDto } from '../dto/verify-recovery-code.response.dto';
import { DisableTwoFactorDto } from '../dto/disable-two-factor.dto';
import { DisableTwoFactorResponseDto } from '../dto/disable-two-factor.response.dto';

@Injectable()
export class TwoFactorService {
  constructor(
    private readonly twoFactorRepo: TwoFactorRepo,
    private readonly redisService: RedisService,
  ) {}

  async getStatus(
    dto: GetTwoFactorStatusDto,
  ): Promise<TwoFactorStatusResponseDto> {
    const credential = await this.twoFactorRepo.findCredentialBySubject({
      serviceKey: dto.serviceKey,
      subjectType: dto.subjectType,
      subjectId: dto.subjectId,
    });

    if (!credential || !credential.isEnabled || credential.disabledAt) {
      return {
        enabled: false,
        method: null,
        recoveryCodesRemaining: 0,
        enabledAt: null,
      };
    }

    const recoveryCodesRemaining =
      await this.twoFactorRepo.countUnusedRecoveryCodes(credential.id);

    return {
      enabled: true,
      method: credential.method as 'totp',
      recoveryCodesRemaining,
      enabledAt: credential.enabledAt
        ? credential.enabledAt.toISOString()
        : null,
    };
  }

  async startSetup(
    dto: StartTwoFactorSetupDto,
  ): Promise<StartTwoFactorSetupResponseDto> {
    const existingCredential = await this.twoFactorRepo.findCredentialBySubject(
      {
        serviceKey: dto.serviceKey,
        subjectType: dto.subjectType,
        subjectId: dto.subjectId,
      },
    );

    if (existingCredential?.isEnabled && !existingCredential.disabledAt) {
      throw new BadRequestException({
        code: 'TWO_FACTOR_ALREADY_ENABLED',
        message:
          'Two-factor authentication is already enabled for this subject.',
      });
    }

    const issuer =
      dto.issuerLabel ||
      process.env.TWO_FACTOR_ISSUER_DEFAULT ||
      dto.serviceKey;

    const accountName =
      dto.accountLabel || `${dto.subjectType}:${dto.subjectId}`;

    const { secret, otpauthUrl } = generateTotpSetup({
      issuer,
      accountName,
    });
    const qrCodeDataUrl = await generateQrCodeDataUrl(otpauthUrl);

    const setupId = randomUUID();
    const ttlSeconds = Number(
      process.env.TWO_FACTOR_SETUP_TTL_SECONDS ||
        TWO_FACTOR_DEFAULT_SETUP_TTL_SECONDS,
    );

    const now = new Date();
    const expiresAt = new Date(now.getTime() * 1 + ttlSeconds * 1000);

    const session: TwoFactorSetupSessionDto = {
      setupId,
      serviceKey: dto.serviceKey,
      subjectType: dto.subjectType,
      subjectId: dto.subjectId,
      tempSecret: secret,
      method: TWO_FACTOR_METHOD_TOTP,
      issuerLabel: issuer,
      accountLabel: accountName,
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };

    await this.redisService.setJson(
      twoFactorRedisKeys.setup(setupId),
      session,
      ttlSeconds,
    );

    return {
      setupId,
      method: 'totp',
      otpauthUrl,
      expiresInSeconds: ttlSeconds,
      qrCodeDataUrl,
    };
  }

  async confirmSetup(
    dto: ConfirmTwoFactorSetupDto,
  ): Promise<ConfirmTwoFactorSetupResponseDto> {
    const session = await this.redisService.getJson<TwoFactorSetupSessionDto>(
      twoFactorRedisKeys.setup(dto.setupId),
    );

    if (!session) {
      throw new NotFoundException({
        code: 'SETUP_NOT_FOUND',
        message: '2FA setup session was not found or has expired.',
      });
    }

    const isValidOtp = verifyTotp({
      token: dto.otp,
      secret: session.tempSecret,
    });

    if (!isValidOtp) {
      throw new BadRequestException({
        code: 'INVALID_OTP',
        message: 'Invalid verification code.',
      });
    }

    const secretEncrypted = encryptText(session.tempSecret);

    const credential = await this.twoFactorRepo.upsertEnabledCredential({
      serviceKey: session.serviceKey,
      subjectType: session.subjectType,
      subjectId: session.subjectId,
      secretEncrypted,
      method: session.method,
    });

    const recoveryCodes = generateRecoveryCodes(10);
    const recoveryCodeHashes = recoveryCodes.map((code) =>
      hashRecoveryCode({
        serviceKey: session.serviceKey,
        subjectType: session.subjectType,
        subjectId: session.subjectId,
        code,
      }),
    );

    await this.twoFactorRepo.replaceRecoveryCodes({
      credentialId: credential.id,
      codeHashes: recoveryCodeHashes,
    });

    await this.redisService.del(twoFactorRedisKeys.setup(dto.setupId));

    return {
      enabled: true,
      recoveryCodes,
      recoveryCodesRemaining: recoveryCodes.length,
    };
  }

  async verify(dto: VerifyTwoFactorDto): Promise<VerifyTwoFactorResponseDto> {
    const credential = await this.twoFactorRepo.findCredentialBySubject({
      serviceKey: dto.serviceKey,
      subjectType: dto.subjectType,
      subjectId: dto.subjectId,
    });

    if (
      !credential ||
      !credential.isEnabled ||
      credential.disabledAt ||
      !credential.secretEncrypted
    ) {
      throw new NotFoundException({
        code: 'TWO_FACTOR_NOT_ENABLED',
        message: 'Two-factor authentication is not enabled for this subject.',
      });
    }

    const secret = decryptText(credential.secretEncrypted);

    const isValidOtp = verifyTotp({
      token: dto.otp,
      secret,
    });

    if (!isValidOtp) {
      throw new BadRequestException({
        code: 'INVALID_OTP',
        message: 'Invalid verification code.',
      });
    }

    await this.twoFactorRepo.touchLastVerifiedAt(credential.id);

    return {
      verified: true,
      verifiedAt: new Date().toISOString(),
    };
  }

  async verifyRecoveryCode(
    dto: VerifyRecoveryCodeDto,
  ): Promise<VerifyRecoveryCodeResponseDto> {
    const credential = await this.twoFactorRepo.findCredentialBySubject({
      serviceKey: dto.serviceKey,
      subjectType: dto.subjectType,
      subjectId: dto.subjectId,
    });

    if (!credential || !credential.isEnabled || credential.disabledAt) {
      throw new NotFoundException({
        code: 'TWO_FACTOR_NOT_ENABLED',
        message: 'Two-factor authentication is not enabled for this subject.',
      });
    }

    const codeHash = hashRecoveryCode({
      serviceKey: dto.serviceKey,
      subjectType: dto.subjectType,
      subjectId: dto.subjectId,
      code: dto.recoveryCode,
    });

    const recoveryCodeRow = await this.twoFactorRepo.findUnusedRecoveryCode({
      credentialId: credential.id,
      codeHash,
    });

    if (!recoveryCodeRow) {
      throw new BadRequestException({
        code: 'INVALID_RECOVERY_CODE',
        message: 'Invalid recovery code.',
      });
    }

    await this.twoFactorRepo.markRecoveryCodeUsed(recoveryCodeRow.id);
    await this.twoFactorRepo.touchLastVerifiedAt(credential.id);

    const recoveryCodesRemaining =
      await this.twoFactorRepo.countUnusedRecoveryCodes(credential.id);

    return {
      verified: true,
      verifiedAt: new Date().toISOString(),
      recoveryCodesRemaining,
    };
  }

  async disable(
    dto: DisableTwoFactorDto,
  ): Promise<DisableTwoFactorResponseDto> {
    const hasOtp = !!dto.otp;
    const hasRecoveryCode = !!dto.recoveryCode;

    if ((!hasOtp && !hasRecoveryCode) || (hasOtp && hasRecoveryCode)) {
      throw new BadRequestException({
        code: 'INVALID_DISABLE_PROOF',
        message: 'Provide exactly one of otp or recoveryCode.',
      });
    }

    const credential = await this.twoFactorRepo.findCredentialBySubject({
      serviceKey: dto.serviceKey,
      subjectType: dto.subjectType,
      subjectId: dto.subjectId,
    });

    if (!credential || !credential.isEnabled || credential.disabledAt) {
      throw new NotFoundException({
        code: 'TWO_FACTOR_NOT_ENABLED',
        message: 'Two-factor authentication is not enabled for this subject.',
      });
    }

    if (dto.otp) {
      if (!credential.secretEncrypted) {
        throw new NotFoundException({
          code: 'TWO_FACTOR_NOT_ENABLED',
          message: 'Two-factor authentication is not enabled for this subject.',
        });
      }

      const secret = decryptText(credential.secretEncrypted);

      const isValidOtp = verifyTotp({
        token: dto.otp,
        secret,
      });

      if (!isValidOtp) {
        throw new BadRequestException({
          code: 'INVALID_OTP',
          message: 'Invalid verification code.',
        });
      }
    }

    if (dto.recoveryCode) {
      const codeHash = hashRecoveryCode({
        serviceKey: dto.serviceKey,
        subjectType: dto.subjectType,
        subjectId: dto.subjectId,
        code: dto.recoveryCode,
      });

      const consumed = await this.twoFactorRepo.consumeRecoveryCode({
        credentialId: credential.id,
        codeHash,
      });

      if (!consumed) {
        throw new BadRequestException({
          code: 'INVALID_RECOVERY_CODE',
          message: 'Invalid recovery code.',
        });
      }
    }

    await this.twoFactorRepo.disableCredentialAndDeleteRecoveryCodes(
      credential.id,
    );

    return {
      disabled: true,
      disabledAt: new Date().toISOString(),
    };
  }
}
