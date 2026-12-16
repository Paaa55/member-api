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
import { CouponsService } from './coupons.service.js';
import {
  CreateCouponDto,
  FindCouponsDto,
  PublicCouponsQueryDto,
  UpdateCouponDto,
} from './dto/coupon.dto.js';

@ApiTags('Public CMS')
@Controller('cms/coupons')
export class PublicCouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @ApiOperation({ summary: 'List active member coupons' })
  @Get()
  findPublic(@Query() query: PublicCouponsQueryDto) {
    return this.couponsService.findPublic(query);
  }
}

@ApiTags('Admin - Coupons')
@ApiBearerAuth('access-token')
@UseGuards(StaffAuthGuard)
@Controller('admin/member/coupons')
export class AdminCouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @ApiOperation({ summary: 'Admin list coupons with pagination & filters' })
  @Get()
  findAll(@Query() query: FindCouponsDto) {
    return this.couponsService.findAll(query);
  }

  @ApiOperation({ summary: 'Admin get coupon by ID' })
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.couponsService.findOne(id);
  }

  @ApiOperation({ summary: 'Admin create coupon' })
  @Post()
  create(@Body() dto: CreateCouponDto, @CurrentStaff() staff?: StaffActor) {
    return this.couponsService.create(dto, staff);
  }

  @ApiOperation({ summary: 'Admin update coupon' })
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCouponDto,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.couponsService.update(id, dto, staff);
  }

  @ApiOperation({ summary: 'Admin delete coupon' })
  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.couponsService.remove(id, staff);
  }
}
