import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LineLoginDto {
  @ApiProperty({
    description: 'LINE ID Token obtained from LIFF',
    example: 'eyJhbGciOi...',
  })
  @IsString()
  @IsNotEmpty()
  idToken: string;
}
