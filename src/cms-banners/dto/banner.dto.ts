import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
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
import { CmsBannerSlot, CmsChannel } from '../../generated/prisma/client.js';

export class CreateBannerDto {
  @ApiProperty({ example: 'โปรเดือดกลางเดือน ลดสูงสุด 40%' })
  @IsString()
  @MaxLength(160)
  title!: string;

  @ApiPropertyOptional({ example: 'เฉพาะสมาชิก TJ Member ทุกสาขาภาคใต้' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  subtitle?: string;

  @ApiPropertyOptional({ enum: CmsChannel, default: CmsChannel.BOTH })
  @IsOptional()
  @IsEnum(CmsChannel)
  channel?: CmsChannel;

  @ApiPropertyOptional({ enum: CmsBannerSlot, default: CmsBannerSlot.HERO })
  @IsOptional()
  @IsEnum(CmsBannerSlot)
  slot?: CmsBannerSlot;

  @ApiProperty({ example: 'https://cdn.tuenjaipanit.com/banners/hero-01.webp' })
  @IsString()
  @MaxLength(1000)
  desktopImageUrl!: string;

  @ApiPropertyOptional({ example: 'https://cdn.tuenjaipanit.com/banners/hero-01-mobile.webp' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  mobileImageUrl?: string;

  @ApiPropertyOptional({ example: '/promotions' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  linkUrl?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ example: '2026-12-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  startAt?: string;

  @ApiPropertyOptional({ example: '2026-12-31T23:59:59.000Z' })
  @IsOptional()
  @IsDateString()
  endAt?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateBannerDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  subtitle?: string | null;

  @ApiPropertyOptional({ enum: CmsChannel })
  @IsOptional()
  @IsEnum(CmsChannel)
  channel?: CmsChannel;

  @ApiPropertyOptional({ enum: CmsBannerSlot })
  @IsOptional()
  @IsEnum(CmsBannerSlot)
  slot?: CmsBannerSlot;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  desktopImageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  mobileImageUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  linkUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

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
  @IsBoolean()
  isActive?: boolean;
}

export class FindBannersDto {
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

  @ApiPropertyOptional({ enum: CmsBannerSlot })
  @IsOptional()
  @IsEnum(CmsBannerSlot)
  slot?: CmsBannerSlot;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  isActive?: boolean;
}

export class PublicBannersQueryDto {
  @ApiPropertyOptional({ enum: CmsChannel })
  @IsOptional()
  @IsEnum(CmsChannel)
  channel?: CmsChannel;

  @ApiPropertyOptional({ enum: CmsBannerSlot })
  @IsOptional()
  @IsEnum(CmsBannerSlot)
  slot?: CmsBannerSlot;
}
