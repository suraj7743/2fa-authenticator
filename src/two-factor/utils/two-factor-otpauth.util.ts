import { authenticator } from 'otplib';
import { qrcode } from 'qrcode';

authenticator.options = {
  window: 1,
};

export function generateTotpSetup(params: {
  issuer: string;
  accountName: string;
}): {
  secret: string;
  otpauthUrl: string;
} {
  const secret = authenticator.generateSecret();
  const otpauthUrl = authenticator.keyuri(
    params.accountName,
    params.issuer,
    secret,
  );

  return { secret, otpauthUrl };
}

export function verifyTotp(params: { token: string; secret: string }): boolean {
  return authenticator.verify({
    token: params.token,
    secret: params.secret,
  });
}
