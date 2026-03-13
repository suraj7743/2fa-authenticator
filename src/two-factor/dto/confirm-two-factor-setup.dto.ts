import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Length, MaxLength } from 'class-validator';

export class ConfirmTwoFactorSetupDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Transform(({ value }) => String(value).trim())
  setupId!: string;

  @IsString()
  @IsNotEmpty()
  @Length(6, 8)
  @Transform(({ value }) => String(value).trim())
  otp!: string;
}
