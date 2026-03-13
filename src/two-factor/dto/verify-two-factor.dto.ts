import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import {
  TwoFactorSubjectType,
  TwoFactorSubjectKey,
} from '../enums/two-factor-subject-type.enum';

export class VerifyTwoFactorDto {
  @IsEnum(TwoFactorSubjectKey)
  serviceKey!: string;

  @IsEnum(TwoFactorSubjectType)
  subjectType!: TwoFactorSubjectType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  @Transform(({ value }) => String(value).trim())
  subjectId!: string;

  @IsString()
  @IsNotEmpty()
  @Length(6, 8)
  @Transform(({ value }) => String(value).trim())
  otp!: string;
}
