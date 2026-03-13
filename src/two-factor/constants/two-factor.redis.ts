export const twoFactorRedisKeys = {
  setup: (setupId: string) => `2fa:setup:${setupId}`,
};
