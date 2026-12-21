import { Module } from '@nestjs/common';
import {
  AdminCmsRetailBlocksController,
  PublicCmsRetailBlocksController,
} from './cms-retail-blocks.controller.js';
import { CmsRetailBlocksService } from './cms-retail-blocks.service.js';

@Module({
  controllers: [
    PublicCmsRetailBlocksController,
    AdminCmsRetailBlocksController,
  ],
  providers: [CmsRetailBlocksService],
  exports: [CmsRetailBlocksService],
})
export class CmsRetailBlocksModule {}
