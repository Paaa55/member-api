import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  Length,
  Matches,
  IsUUID,
  IsPhoneNumber,
} from 'class-validator';

export class VerifyOtpDto {
  @ApiProperty({
    example: '+66812345678',
  })
  @IsPhoneNumber()
  phone: string;

  @ApiProperty({
    example: '123456',
  })
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  code: string;

  @ApiProperty({
    example: '00000000-0000-4000-8000-000000000000',
    description: 'OTP challenge ID returned by request-otp',
  })
  @IsUUID()
  challengeId: string;
}
