import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { StaffActor } from './staff-auth.types.js';

export interface RecordAuditParams {
  staff?: StaffActor;
  action: string;
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  reason?: string;
}

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(params: RecordAuditParams): Promise<void> {
    try {
      await this.prisma.adminAuditLog.create({
        data: {
          staffId: params.staff?.id ?? null,
          staffName: params.staff?.name ?? params.staff?.username ?? null,
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId,
          beforeJson:
            params.before !== undefined
              ? (JSON.parse(JSON.stringify(params.before)) as Prisma.InputJsonValue)
              : undefined,
          afterJson:
            params.after !== undefined
              ? (JSON.parse(JSON.stringify(params.after)) as Prisma.InputJsonValue)
              : undefined,
          reason: params.reason ?? null,
        },
      });
    } catch (error) {
      this.logger.warn(
        `Failed to record audit log for ${params.entityType}:${params.entityId}: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
    }
  }
}
