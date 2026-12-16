import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { StaffAuthGuard } from '../admin-auth/staff-auth.guard.js';
import { CurrentStaff } from '../admin-auth/current-staff.decorator.js';
import type { StaffActor } from '../admin-auth/staff-auth.types.js';
import { MissionDisplaysService } from './mission-displays.service.js';
import { UpsertMissionDisplayDto } from './dto/mission-display.dto.js';

@ApiTags('Public CMS')
@Controller('cms/mission-displays')
export class PublicMissionDisplaysController {
  constructor(
    private readonly missionDisplaysService: MissionDisplaysService,
  ) {}

  @ApiOperation({ summary: 'List active POS mission display overlays for TJ Member' })
  @Get()
  findPublic() {
    return this.missionDisplaysService.findPublic();
  }
}

@ApiTags('Admin - Mission Displays')
@ApiBearerAuth('access-token')
@UseGuards(StaffAuthGuard)
@Controller('admin/member/mission-displays')
export class AdminMissionDisplaysController {
  constructor(
    private readonly missionDisplaysService: MissionDisplaysService,
  ) {}

  @ApiOperation({ summary: 'Admin list all mission display overlays' })
  @Get()
  findAll() {
    return this.missionDisplaysService.findAll();
  }

  @ApiOperation({ summary: 'Admin upsert display overlay for a POS mission ID' })
  @Put(':posMissionId')
  upsert(
    @Param('posMissionId', ParseIntPipe) posMissionId: number,
    @Body() dto: UpsertMissionDisplayDto,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.missionDisplaysService.upsert(posMissionId, dto, staff);
  }

  @ApiOperation({ summary: 'Admin delete display overlay for a POS mission ID' })
  @Delete(':posMissionId')
  remove(
    @Param('posMissionId', ParseIntPipe) posMissionId: number,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.missionDisplaysService.remove(posMissionId, staff);
  }
}
