import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  TwoFactorSubjectType,
  TwoFactorSubjectKey,
} from '../enums/two-factor-subject-type.enum';

export class VerifyRecoveryCodeDto {
  @IsEnum(TwoFactorSubjectKey)
  serviceKey!: TwoFactorSubjectKey;

  @IsEnum(TwoFactorSubjectType)
  subjectType!: TwoFactorSubjectType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  @Transform(({ value }) => String(value).trim())
  subjectId!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(64)
  @Transform(({ value }) => String(value).trim().toUpperCase())
  recoveryCode!: string;
}
