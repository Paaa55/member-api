import { Module } from '@nestjs/common';
import {
  AdminRewardDisplaysController,
  PublicRewardDisplaysController,
} from './reward-displays.controller.js';
import { RewardDisplaysService } from './reward-displays.service.js';

@Module({
  controllers: [PublicRewardDisplaysController, AdminRewardDisplaysController],
  providers: [RewardDisplaysService],
})
export class RewardDisplaysModule {}
