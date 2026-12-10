import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateMemberDto {
  @ApiProperty({
    example: 'Somchai Jaidee',
    description: 'Member full name',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({
    example: 'U123456789',
    description: 'LINE User ID',
  })
  @IsOptional()
  @IsString()
  lineUserId?: string;

  @ApiPropertyOptional({
    example: '0812345678',
    description: 'Thai mobile phone number',
  })
  @IsOptional()
  @Matches(/^0[0-9]{9}$/)
  phone?: string;
}
