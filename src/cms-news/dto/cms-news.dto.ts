import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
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
import { CmsNewsCategory } from '../../generated/prisma/client.js';

export class CreateCmsNewsDto {
  @ApiPropertyOptional({ example: 'tj-member-digital-card-upgrade' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  slug?: string;

  @ApiProperty({ example: 'เตือนใจพาณิชย์เปิดตัว TJ Member โฉมใหม่' })
  @IsString()
  @MaxLength(240)
  title!: string;

  @ApiProperty({ example: 'ยกระดับประสบการณ์สมาชิกให้ตรวจสอบคะแนนสะสมและคูปองได้รวดเร็ว' })
  @IsString()
  @MaxLength(600)
  summary!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  content?: string | null;

  @ApiPropertyOptional({ enum: CmsNewsCategory, default: CmsNewsCategory.ANNOUNCEMENT })
  @IsOptional()
  @IsEnum(CmsNewsCategory)
  category?: CmsNewsCategory;

  @ApiProperty({ example: 'https://example.public.blob.vercel-storage.com/tj-member/news/sample.jpg' })
  @IsString()
  @MaxLength(1000)
  imageUrl!: string;

  @ApiPropertyOptional({ example: 'อ่าน 2 นาที' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  readTimeLabel?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  publishedAt?: string | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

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

export class UpdateCmsNewsDto extends PartialType(CreateCmsNewsDto) {}

export class FindCmsNewsDto {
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

  @ApiPropertyOptional({ enum: CmsNewsCategory })
  @IsOptional()
  @IsEnum(CmsNewsCategory)
  category?: CmsNewsCategory;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  isActive?: boolean;
}
