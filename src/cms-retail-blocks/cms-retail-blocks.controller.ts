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
import { RetailBlockSection } from '../generated/prisma/client.js';
import { StaffAuthGuard } from '../admin-auth/staff-auth.guard.js';
import { CurrentStaff } from '../admin-auth/current-staff.decorator.js';
import type { StaffActor } from '../admin-auth/staff-auth.types.js';
import { CmsRetailBlocksService } from './cms-retail-blocks.service.js';
import {
  CreateCmsRetailBlockDto,
  FindCmsRetailBlocksDto,
  UpdateCmsRetailBlockDto,
} from './dto/cms-retail-block.dto.js';

@ApiTags('Public CMS')
@Controller('cms/retail-blocks')
export class PublicCmsRetailBlocksController {
  constructor(private readonly service: CmsRetailBlocksService) {}

  @ApiOperation({ summary: 'List active Retail Website homepage blocks (all or filtered by section)' })
  @ApiQuery({ name: 'section', required: false, enum: RetailBlockSection })
  @Get()
  findPublic(@Query('section') section?: RetailBlockSection) {
    return this.service.findPublic(section);
  }
}

@ApiTags('Admin - Retail Home')
@ApiBearerAuth('access-token')
@UseGuards(StaffAuthGuard)
@Controller('admin/member/retail-blocks')
export class AdminCmsRetailBlocksController {
  constructor(private readonly service: CmsRetailBlocksService) {}

  @ApiOperation({ summary: 'Admin list Retail Website homepage blocks' })
  @Get()
  findAll(@Query() query: FindCmsRetailBlocksDto) {
    return this.service.findAll(query);
  }

  @ApiOperation({ summary: 'Admin get Retail Website block by ID' })
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @ApiOperation({ summary: 'Admin create Retail Website block' })
  @Post()
  create(
    @Body() dto: CreateCmsRetailBlockDto,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.service.create(dto, staff);
  }

  @ApiOperation({ summary: 'Admin update Retail Website block' })
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCmsRetailBlockDto,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.service.update(id, dto, staff);
  }

  @ApiOperation({ summary: 'Admin delete Retail Website block' })
  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.service.remove(id, staff);
  }
}
