import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import {
  TwoFactorSubjectKey,
  TwoFactorSubjectType,
} from '../enums/two-factor-subject-type.enum';

export class GetTwoFactorStatusDto {
  @IsEnum(TwoFactorSubjectKey)
  serviceKey!: TwoFactorSubjectKey;

  @IsEnum(TwoFactorSubjectType)
  subjectType!: TwoFactorSubjectType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  @Transform(({ value }) => String(value).trim())
  subjectId!: string;
}
