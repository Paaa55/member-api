import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { MembersModule } from './members/members.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AdminAuthModule } from './admin-auth/admin-auth.module.js';
import { CmsBannersModule } from './cms-banners/cms-banners.module.js';
import { CmsPromotionsModule } from './cms-promotions/cms-promotions.module.js';
import { CouponsModule } from './coupons/coupons.module.js';
import { MissionDisplaysModule } from './mission-displays/mission-displays.module.js';
import { RewardDisplaysModule } from './reward-displays/reward-displays.module.js';
import { CmsRetailBlocksModule } from './cms-retail-blocks/cms-retail-blocks.module.js';
import { CmsNewsModule } from './cms-news/cms-news.module.js';
import { MediaModule } from './media/media.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    PrismaModule,
    AdminAuthModule,
    MembersModule,
    AuthModule,
    CmsBannersModule,
    CmsPromotionsModule,
    CouponsModule,
    MissionDisplaysModule,
    RewardDisplaysModule,
    CmsRetailBlocksModule,
    CmsNewsModule,
    MediaModule,
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'member-api',
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
