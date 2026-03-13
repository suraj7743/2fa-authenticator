import * as QRCode from 'qrcode';

export async function generateQrCodeDataUrl(
  otpauthUrl: string,
): Promise<string> {
  return QRCode.toDataURL(otpauthUrl);
}
