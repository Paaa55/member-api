import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsPhoneNumber } from 'class-validator';
import { OtpPurpose } from '../../generated/prisma/enums.js';

export { OtpPurpose };

export class RequestOtpDto {
  @ApiProperty({
    example: '+66812345678',
    description: 'Phone number in international format',
  })
  @IsPhoneNumber()
  phone: string;

  @ApiProperty({
    enum: OtpPurpose,
    example: OtpPurpose.PHONE_REGISTRATION,
  })
  @IsEnum(OtpPurpose)
  purpose: OtpPurpose;
}
