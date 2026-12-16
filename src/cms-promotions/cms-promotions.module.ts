import { Module } from '@nestjs/common';
import {
  AdminCmsPromotionsController,
  PublicCmsPromotionsController,
} from './cms-promotions.controller.js';
import { CmsPromotionsService } from './cms-promotions.service.js';

@Module({
  controllers: [PublicCmsPromotionsController, AdminCmsPromotionsController],
  providers: [CmsPromotionsService],
})
export class CmsPromotionsModule {}
