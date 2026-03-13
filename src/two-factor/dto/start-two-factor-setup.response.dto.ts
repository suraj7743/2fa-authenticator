export class StartTwoFactorSetupResponseDto {
  setupId!: string;
  method!: 'totp';
  otpauthUrl!: string;
  qrCodeDataUrl!: string;
  expiresInSeconds!: number;
}
