import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { TwoFactorSubjectType } from '../enums/two-factor-subject-type.enum';

@Injectable()
export class TwoFactorRepo {
  constructor(private readonly prisma: PrismaService) {}

  async findCredentialBySubject(params: {
    serviceKey: string;
    subjectType: TwoFactorSubjectType;
    subjectId: string;
  }) {
    const { serviceKey, subjectType, subjectId } = params;

    return this.prisma.twoFactorCredential.findUnique({
      where: {
        serviceKey_subjectType_subjectId: {
          serviceKey,
          subjectType,
          subjectId,
        },
      },
    });
  }

  async countUnusedRecoveryCodes(credentialId: string): Promise<number> {
    return this.prisma.twoFactorRecoveryCode.count({
      where: {
        credentialId,
        usedAt: null,
      },
    });
  }

  async upsertEnabledCredential(params: {
    serviceKey: string;
    subjectType: TwoFactorSubjectType;
    subjectId: string;
    secretEncrypted: string;
    method: string;
  }) {
    const { serviceKey, subjectType, subjectId, secretEncrypted, method } =
      params;
    const now = new Date();

    return this.prisma.twoFactorCredential.upsert({
      where: {
        serviceKey_subjectType_subjectId: {
          serviceKey,
          subjectType,
          subjectId,
        },
      },
      create: {
        serviceKey,
        subjectType,
        subjectId,
        method,
        isEnabled: true,
        secretEncrypted,
        enabledAt: now,
        disabledAt: null,
        lastVerifiedAt: now,
      },
      update: {
        method,
        isEnabled: true,
        secretEncrypted,
        enabledAt: now,
        disabledAt: null,
        lastVerifiedAt: now,
      },
    });
  }

  async replaceRecoveryCodes(params: {
    credentialId: string;
    codeHashes: string[];
  }): Promise<void> {
    const { credentialId, codeHashes } = params;

    await this.prisma.$transaction([
      this.prisma.twoFactorRecoveryCode.deleteMany({
        where: { credentialId },
      }),
      this.prisma.twoFactorRecoveryCode.createMany({
        data: codeHashes.map((codeHash) => ({
          credentialId,
          codeHash,
        })),
      }),
    ]);
  }

  async touchLastVerifiedAt(credentialId: string): Promise<void> {
    await this.prisma.twoFactorCredential.update({
      where: { id: credentialId },
      data: {
        lastVerifiedAt: new Date(),
      },
    });
  }

  async findUnusedRecoveryCode(params: {
    credentialId: string;
    codeHash: string;
  }) {
    const { credentialId, codeHash } = params;

    return this.prisma.twoFactorRecoveryCode.findFirst({
      where: {
        credentialId,
        codeHash,
        usedAt: null,
      },
    });
  }

  async markRecoveryCodeUsed(recoveryCodeId: string): Promise<void> {
    await this.prisma.twoFactorRecoveryCode.update({
      where: { id: recoveryCodeId },
      data: {
        usedAt: new Date(),
      },
    });
  }

  async disableCredential(credentialId: string): Promise<void> {
    await this.prisma.twoFactorCredential.update({
      where: { id: credentialId },
      data: {
        isEnabled: false,
        secretEncrypted: null,
        disabledAt: new Date(),
      },
    });
  }

  async consumeRecoveryCode(params: {
    credentialId: string;
    codeHash: string;
  }): Promise<boolean> {
    const result = await this.prisma.twoFactorRecoveryCode.updateMany({
      where: {
        credentialId: params.credentialId,
        codeHash: params.codeHash,
        usedAt: null,
      },
      data: {
        usedAt: new Date(),
      },
    });

    return result.count > 0;
  }

  async deleteRecoveryCodesByCredentialId(credentialId: string): Promise<void> {
    await this.prisma.twoFactorRecoveryCode.deleteMany({
      where: { credentialId },
    });
  }

  async disableCredentialAndDeleteRecoveryCodes(
    credentialId: string,
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.twoFactorCredential.update({
        where: { id: credentialId },
        data: {
          isEnabled: false,
          secretEncrypted: null,
          disabledAt: new Date(),
        },
      }),
      this.prisma.twoFactorRecoveryCode.deleteMany({
        where: { credentialId },
      }),
    ]);
  }
}
