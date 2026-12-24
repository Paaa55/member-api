import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { CmsChannel } from '../../generated/prisma/client.js';

export class CreatePromotionDto {
  @ApiPropertyOptional({ example: 'mid-month-mega-deal-dec-2026' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  slug?: string;

  @ApiProperty({ example: 'ลดแรงกลางเดือน ของใช้ในบ้านเริ่ม 20 บาท' })
  @IsString()
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ example: 'ช้อปครบ 200฿ รับแต้มคูณ 2 เฉพาะสมาชิก TJ Member' })
  @IsOptional()
  @IsString()
  @MaxLength(400)
  summary?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiProperty({ example: 'https://cdn.tuenjaipanit.com/promos/promo-dec.webp' })
  @IsString()
  @MaxLength(1000)
  imageUrl!: string;

  @ApiPropertyOptional({ example: 'ลดสูงสุด 40%' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  badge?: string;

  @ApiPropertyOptional({ enum: CmsChannel, default: CmsChannel.BOTH })
  @IsOptional()
  @IsEnum(CmsChannel)
  channel?: CmsChannel;

  @ApiPropertyOptional({ type: [String], example: ['001', '002'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  branchCodes?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endAt?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdatePromotionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(400)
  summary?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  imageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  badge?: string | null;

  @ApiPropertyOptional({ enum: CmsChannel })
  @IsOptional()
  @IsEnum(CmsChannel)
  channel?: CmsChannel;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  branchCodes?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startAt?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endAt?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class FindPromotionsDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: CmsChannel })
  @IsOptional()
  @IsEnum(CmsChannel)
  channel?: CmsChannel;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  isActive?: boolean;
}

export class PublicPromotionsQueryDto {
  @ApiPropertyOptional({ enum: CmsChannel })
  @IsOptional()
  @IsEnum(CmsChannel)
  channel?: CmsChannel;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  featured?: boolean;
}
