export class ConfirmTwoFactorSetupResponseDto {
  enabled!: boolean;
  recoveryCodes!: string[];
  recoveryCodesRemaining!: number;
}
