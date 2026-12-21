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
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CmsNewsCategory } from '../generated/prisma/client.js';
import { StaffAuthGuard } from '../admin-auth/staff-auth.guard.js';
import { CurrentStaff } from '../admin-auth/current-staff.decorator.js';
import type { StaffActor } from '../admin-auth/staff-auth.types.js';
import { CmsNewsService } from './cms-news.service.js';
import {
  CreateCmsNewsDto,
  FindCmsNewsDto,
  UpdateCmsNewsDto,
} from './dto/cms-news.dto.js';

@ApiTags('Public CMS')
@Controller('cms/news')
export class PublicCmsNewsController {
  constructor(private readonly service: CmsNewsService) {}

  @ApiOperation({ summary: 'List active Retail Website news & community articles' })
  @ApiQuery({ name: 'category', required: false, enum: CmsNewsCategory })
  @Get()
  findPublic(@Query('category') category?: CmsNewsCategory) {
    return this.service.findPublic(category);
  }
}

@ApiTags('Admin - News')
@ApiBearerAuth('access-token')
@UseGuards(StaffAuthGuard)
@Controller('admin/member/news')
export class AdminCmsNewsController {
  constructor(private readonly service: CmsNewsService) {}

  @ApiOperation({ summary: 'Admin list news & activity articles' })
  @Get()
  findAll(@Query() query: FindCmsNewsDto) {
    return this.service.findAll(query);
  }

  @ApiOperation({ summary: 'Admin get news article by ID' })
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @ApiOperation({ summary: 'Admin create news article' })
  @Post()
  create(
    @Body() dto: CreateCmsNewsDto,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.service.create(dto, staff);
  }

  @ApiOperation({ summary: 'Admin update news article' })
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCmsNewsDto,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.service.update(id, dto, staff);
  }

  @ApiOperation({ summary: 'Admin delete news article' })
  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.service.remove(id, staff);
  }
}
