import { Module } from '@nestjs/common';
import {
  AdminMissionDisplaysController,
  PublicMissionDisplaysController,
} from './mission-displays.controller.js';
import { MissionDisplaysService } from './mission-displays.service.js';

@Module({
  controllers: [
    PublicMissionDisplaysController,
    AdminMissionDisplaysController,
  ],
  providers: [MissionDisplaysService],
})
export class MissionDisplaysModule {}
