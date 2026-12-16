import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { StaffAuthGuard } from '../admin-auth/staff-auth.guard.js';
import { CurrentStaff } from '../admin-auth/current-staff.decorator.js';
import type { StaffActor } from '../admin-auth/staff-auth.types.js';
import { CmsPromotionsService } from './cms-promotions.service.js';
import {
  CreatePromotionDto,
  FindPromotionsDto,
  PublicPromotionsQueryDto,
  UpdatePromotionDto,
} from './dto/promotion.dto.js';

@ApiTags('Public CMS')
@Controller('cms/promotions')
export class PublicCmsPromotionsController {
  constructor(private readonly promotionsService: CmsPromotionsService) {}

  @ApiOperation({ summary: 'List active promotions for Retail Website / LINE MINI App' })
  @Get()
  findPublic(@Query() query: PublicPromotionsQueryDto) {
    return this.promotionsService.findPublic(query);
  }
}

@ApiTags('Admin - Promotions')
@ApiBearerAuth('access-token')
@UseGuards(StaffAuthGuard)
@Controller('admin/member/promotions')
export class AdminCmsPromotionsController {
  constructor(private readonly promotionsService: CmsPromotionsService) {}

  @ApiOperation({ summary: 'Admin list promotions with pagination & filters' })
  @Get()
  findAll(@Query() query: FindPromotionsDto) {
    return this.promotionsService.findAll(query);
  }

  @ApiOperation({ summary: 'Admin get promotion by ID' })
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.promotionsService.findOne(id);
  }

  @ApiOperation({ summary: 'Admin create promotion' })
  @Post()
  create(@Body() dto: CreatePromotionDto, @CurrentStaff() staff?: StaffActor) {
    return this.promotionsService.create(dto, staff);
  }

  @ApiOperation({ summary: 'Admin update promotion' })
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePromotionDto,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.promotionsService.update(id, dto, staff);
  }

  @ApiOperation({ summary: 'Admin delete promotion' })
  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.promotionsService.remove(id, staff);
  }
}
