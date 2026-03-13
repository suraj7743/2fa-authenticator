import { Controller, Get, Query, Post, Body } from '@nestjs/common';
import { TwoFactorService } from '../services/two-factor.service';
import { GetTwoFactorStatusDto } from '../dto/get-two-factor-status.dto';
import { TwoFactorStatusResponseDto } from '../dto/two-factor-status.response.dto';
import { ApiResponseDto } from '../dto/wrapper-response';
import { StartTwoFactorSetupDto } from '../dto/start-two-factor-setup.dto';
import { StartTwoFactorSetupResponseDto } from '../dto/start-two-factor-setup.response.dto';
import { ConfirmTwoFactorSetupDto } from '../dto/confirm-two-factor-setup.dto';
import { ConfirmTwoFactorSetupResponseDto } from '../dto/confirm-two-factor-setup.response.dto';
import { VerifyTwoFactorDto } from '../dto/verify-two-factor.dto';
import { VerifyTwoFactorResponseDto } from '../dto/verify-two-factor.response.dto';
import { VerifyRecoveryCodeDto } from '../dto/verify-recovery-code.dto';
import { VerifyRecoveryCodeResponseDto } from '../dto/verify-recovery-code.response.dto';
import { DisableTwoFactorDto } from '../dto/disable-two-factor.dto';
import { DisableTwoFactorResponseDto } from '../dto/disable-two-factor.response.dto';

@Controller('2fa')
export class TwoFactorController {
  constructor(private readonly twoFactorService: TwoFactorService) {}

  @Get('status')
  async getStatus(
    @Query() query: GetTwoFactorStatusDto,
  ): Promise<ApiResponseDto<TwoFactorStatusResponseDto>> {
    const data = await this.twoFactorService.getStatus(query);

    return {
      success: true,
      data,
    };
  }

  @Post('setup/start')
  async startSetup(
    @Body() body: StartTwoFactorSetupDto,
  ): Promise<{ success: true; data: StartTwoFactorSetupResponseDto }> {
    const data = await this.twoFactorService.startSetup(body);

    return {
      success: true,
      data,
    };
  }

  @Post('setup/confirm')
  async confirmSetup(
    @Body() body: ConfirmTwoFactorSetupDto,
  ): Promise<{ success: true; data: ConfirmTwoFactorSetupResponseDto }> {
    const data = await this.twoFactorService.confirmSetup(body);

    return {
      success: true,
      data,
    };
  }

  @Post('verify')
  async verify(
    @Body() body: VerifyTwoFactorDto,
  ): Promise<{ success: true; data: VerifyTwoFactorResponseDto }> {
    const data = await this.twoFactorService.verify(body);

    return {
      success: true,
      data,
    };
  }

  @Post('verify-recovery')
  async verifyRecoveryCode(
    @Body() body: VerifyRecoveryCodeDto,
  ): Promise<{ success: true; data: VerifyRecoveryCodeResponseDto }> {
    const data = await this.twoFactorService.verifyRecoveryCode(body);

    return {
      success: true,
      data,
    };
  }

  @Post('disable')
  async disable(
    @Body() body: DisableTwoFactorDto,
  ): Promise<{ success: true; data: DisableTwoFactorResponseDto }> {
    const data = await this.twoFactorService.disable(body);

    return {
      success: true,
      data,
    };
  }
}
