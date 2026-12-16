import { Module } from '@nestjs/common';
import {
  AdminCmsBannersController,
  PublicCmsBannersController,
} from './cms-banners.controller.js';
import { CmsBannersService } from './cms-banners.service.js';

@Module({
  controllers: [PublicCmsBannersController, AdminCmsBannersController],
  providers: [CmsBannersService],
})
export class CmsBannersModule {}
