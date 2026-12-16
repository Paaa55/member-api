import { Module } from '@nestjs/common';
import {
  AdminCouponsController,
  PublicCouponsController,
} from './coupons.controller.js';
import { CouponsService } from './coupons.service.js';

@Module({
  controllers: [PublicCouponsController, AdminCouponsController],
  providers: [CouponsService],
})
export class CouponsModule {}
