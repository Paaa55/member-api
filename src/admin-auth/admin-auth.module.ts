import { Global, Module } from '@nestjs/common';
import { StaffAuthGuard } from './staff-auth.guard.js';
import { AuditLogService } from './audit-log.service.js';

@Global()
@Module({
  providers: [StaffAuthGuard, AuditLogService],
  exports: [StaffAuthGuard, AuditLogService],
})
export class AdminAuthModule {}
