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
import { CmsBannersService } from './cms-banners.service.js';
import {
  CreateBannerDto,
  FindBannersDto,
  PublicBannersQueryDto,
  UpdateBannerDto,
} from './dto/banner.dto.js';

@ApiTags('Public CMS')
@Controller('cms/banners')
export class PublicCmsBannersController {
  constructor(private readonly bannersService: CmsBannersService) {}

  @ApiOperation({ summary: 'List active banners for Retail Website / LINE MINI App' })
  @Get()
  findPublic(@Query() query: PublicBannersQueryDto) {
    return this.bannersService.findPublic(query);
  }
}

@ApiTags('Admin - Banners')
@ApiBearerAuth('access-token')
@UseGuards(StaffAuthGuard)
@Controller('admin/member/banners')
export class AdminCmsBannersController {
  constructor(private readonly bannersService: CmsBannersService) {}

  @ApiOperation({ summary: 'Admin list all banners with pagination & filters' })
  @Get()
  findAll(@Query() query: FindBannersDto) {
    return this.bannersService.findAll(query);
  }

  @ApiOperation({ summary: 'Admin get banner by ID' })
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.bannersService.findOne(id);
  }

  @ApiOperation({ summary: 'Admin create banner' })
  @Post()
  create(@Body() dto: CreateBannerDto, @CurrentStaff() staff?: StaffActor) {
    return this.bannersService.create(dto, staff);
  }

  @ApiOperation({ summary: 'Admin update banner' })
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBannerDto,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.bannersService.update(id, dto, staff);
  }

  @ApiOperation({ summary: 'Admin delete banner' })
  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.bannersService.remove(id, staff);
  }
}
