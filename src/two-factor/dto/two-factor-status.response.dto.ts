export class TwoFactorStatusResponseDto {
  enabled!: boolean;
  method!: 'totp' | null;
  recoveryCodesRemaining!: number;
  enabledAt!: string | null;
}
