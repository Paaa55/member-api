import {
  IsDateString,
  IsOptional,
  IsPhoneNumber,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterLineDto {
  @IsString()
  @MinLength(20)
  registrationToken: string;

  @IsPhoneNumber()
  phone: string;

  @IsUUID()
  challengeId: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsDateString()
  birthDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  homeBranchCode?: string;
}
