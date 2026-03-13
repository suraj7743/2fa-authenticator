import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  TwoFactorSubjectType,
  TwoFactorSubjectKey,
} from '../enums/two-factor-subject-type.enum';

export class StartTwoFactorSetupDto {
  @IsEnum(TwoFactorSubjectKey)
  serviceKey!: TwoFactorSubjectKey;

  @IsEnum(TwoFactorSubjectType)
  subjectType!: TwoFactorSubjectType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  @Transform(({ value }) => String(value).trim())
  subjectId!: string;

  //accoutlabel is what u show in the authenticator app as heading
  @IsOptional()
  @IsString()
  @MaxLength(191)
  @Transform(({ value }) => (value == null ? value : String(value).trim()))
  accountLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }) => (value == null ? value : String(value).trim()))
  issuerLabel?: string;
}
