import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import {
  TwoFactorSubjectType,
  TwoFactorSubjectKey,
} from '../enums/two-factor-subject-type.enum';

export class DisableTwoFactorDto {
  @IsEnum(TwoFactorSubjectKey)
  serviceKey!: TwoFactorSubjectKey;

  @IsEnum(TwoFactorSubjectType)
  subjectType!: TwoFactorSubjectType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  @Transform(({ value }) => String(value).trim())
  subjectId!: string;

  @IsOptional()
  @IsString()
  @Length(6, 8)
  @Transform(({ value }) => (value == null ? value : String(value).trim()))
  otp?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  @Transform(({ value }) =>
    value == null ? value : String(value).trim().toUpperCase(),
  )
  recoveryCode?: string;
}
