import { createHash, randomBytes } from 'crypto';

export function generateRecoveryCodes(count = 10): string[] {
  const codes: string[] = [];

  for (let i = 0; i < count; i++) {
    const raw = randomBytes(8).toString('hex').toUpperCase(); // 16 chars
    const code = `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}`;
    codes.push(code);
  }

  return codes;
}

export function normalizeRecoveryCode(code: string): string {
  return String(code).trim().toUpperCase();
}

export function hashRecoveryCode(params: {
  serviceKey: string;
  subjectType: string;
  subjectId: string;
  code: string;
}): string {
  const normalized = normalizeRecoveryCode(params.code);

  return createHash('sha256')
    .update(
      `${params.serviceKey}:${params.subjectType}:${params.subjectId}:${normalized}`,
    )
    .digest('hex');
}
