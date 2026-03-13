import { TwoFactorSubjectType } from '../enums/two-factor-subject-type.enum';

export class TwoFactorSetupSessionDto {
  setupId!: string;
  serviceKey!: string;
  subjectType!: TwoFactorSubjectType;
  subjectId!: string;
  tempSecret!: string;
  method!: 'totp';
  issuerLabel!: string;
  accountLabel!: string;
  createdAt!: string;
  expiresAt!: string;
}
