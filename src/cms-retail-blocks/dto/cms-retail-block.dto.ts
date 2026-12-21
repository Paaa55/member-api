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
import { RetailBlockSection } from '../../generated/prisma/client.js';

export class CreateCmsRetailBlockDto {
  @ApiProperty({ enum: RetailBlockSection })
  @IsEnum(RetailBlockSection)
  section!: RetailBlockSection;

  @ApiPropertyOptional({
    example: 'LEFT_POSTER',
    description: 'Slot placement within the section (e.g. DEFAULT, LEFT_POSTER, RIGHT_TOP, MINI_DEAL, LEFT_MAIN, RIGHT_BOTTOM)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  placement?: string;

  @ApiPropertyOptional({ example: 'ลด 26%' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  badge?: string | null;

  @ApiProperty({ example: 'แลกคุ้ม! คูปองส่วนลดและของรางวัลสมาชิก' })
  @IsString()
  @MaxLength(220)
  title!: string;

  @ApiPropertyOptional({ example: 'ใช้คะแนน TJ Member แลกรับส่วนลดท้ายบิลทันที' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  subtitle?: string | null;

  @ApiPropertyOptional({ example: 'https://example.public.blob.vercel-storage.com/tj-member/retail/sample.jpg' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  imageUrl?: string | null;

  @ApiPropertyOptional({ example: '/promotions' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  linkUrl?: string | null;

  @ApiPropertyOptional({ default: 0 })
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

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateCmsRetailBlockDto extends PartialType(CreateCmsRetailBlockDto) {}

export class FindCmsRetailBlocksDto {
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

  @ApiPropertyOptional({ enum: RetailBlockSection })
  @IsOptional()
  @IsEnum(RetailBlockSection)
  section?: RetailBlockSection;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  placement?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  isActive?: boolean;
}
