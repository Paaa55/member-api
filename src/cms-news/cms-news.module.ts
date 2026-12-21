import { Module } from '@nestjs/common';
import {
  AdminCmsNewsController,
  PublicCmsNewsController,
} from './cms-news.controller.js';
import { CmsNewsService } from './cms-news.service.js';

@Module({
  controllers: [PublicCmsNewsController, AdminCmsNewsController],
  providers: [CmsNewsService],
  exports: [CmsNewsService],
})
export class CmsNewsModule {}
