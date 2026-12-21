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
import { RewardDisplaysService } from './reward-displays.service.js';
import {
  CreateRewardDisplayDto,
  FindRewardDisplaysDto,
  UpdateRewardDisplayDto,
} from './dto/reward-display.dto.js';

@ApiTags('Public CMS')
@Controller('cms/rewards')
export class PublicRewardDisplaysController {
  constructor(private readonly rewardsService: RewardDisplaysService) {}

  @ApiOperation({ summary: 'List active point-redemption rewards for TJ Member' })
  @Get()
  findPublic() {
    return this.rewardsService.findPublic();
  }
}

@ApiTags('Admin - Rewards')
@ApiBearerAuth('access-token')
@UseGuards(StaffAuthGuard)
@Controller('admin/member/rewards')
export class AdminRewardDisplaysController {
  constructor(private readonly rewardsService: RewardDisplaysService) {}

  @ApiOperation({ summary: 'Admin list reward display items with pagination & search' })
  @Get()
  findAll(@Query() query: FindRewardDisplaysDto) {
    return this.rewardsService.findAll(query);
  }

  @ApiOperation({ summary: 'Admin get reward display item by ID' })
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.rewardsService.findOne(id);
  }

  @ApiOperation({ summary: 'Admin create reward display item' })
  @Post()
  create(
    @Body() dto: CreateRewardDisplayDto,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.rewardsService.create(dto, staff);
  }

  @ApiOperation({ summary: 'Admin update reward display item' })
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRewardDisplayDto,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.rewardsService.update(id, dto, staff);
  }

  @ApiOperation({ summary: 'Admin delete reward display item' })
  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.rewardsService.remove(id, staff);
  }
}
