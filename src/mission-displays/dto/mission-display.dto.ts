import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { MissionDisplayCategory } from '../../generated/prisma/client.js';

export class UpsertMissionDisplayDto {
  @ApiProperty({ example: 'ช้อปครบ 4 ครั้งในเดือนนี้' })
  @IsString()
  @MaxLength(200)
  displayTitle!: string;

  @ApiPropertyOptional({ example: 'ซื้อสินค้าที่ร่วมรายการสะสมครบเป้า รับของรางวัลหน้าร้านทันที' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @ApiProperty({ example: 'ฟรี 1 ชิ้น' })
  @IsString()
  @MaxLength(80)
  rewardLabel!: string;

  @ApiPropertyOptional({
    enum: MissionDisplayCategory,
    default: MissionDisplayCategory.SHOPPING,
  })
  @IsOptional()
  @IsEnum(MissionDisplayCategory)
  category?: MissionDisplayCategory;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  imageUrl?: string | null;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
