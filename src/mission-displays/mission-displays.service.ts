import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MissionDisplayCategory } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditLogService } from '../admin-auth/audit-log.service.js';
import type { StaffActor } from '../admin-auth/staff-auth.types.js';
import { UpsertMissionDisplayDto } from './dto/mission-display.dto.js';

@Injectable()
export class MissionDisplaysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  async findPublic() {
    return this.prisma.memberMissionDisplay.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
    });
  }

  async findAll() {
    return this.prisma.memberMissionDisplay.findMany({
      orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
    });
  }

  async upsert(
    posMissionId: number,
    dto: UpsertMissionDisplayDto,
    staff?: StaffActor,
  ) {
    const existing = await this.prisma.memberMissionDisplay.findUnique({
      where: { posMissionId },
    });
    const sortOrder = dto.sortOrder ?? existing?.sortOrder ?? 0;
    const sortConflict = await this.prisma.memberMissionDisplay.findFirst({
      where: {
        sortOrder,
        posMissionId: { not: posMissionId },
      },
      select: { posMissionId: true, displayTitle: true },
    });
    if (sortConflict) {
      throw new ConflictException(
        `ลำดับการเรียง ${sortOrder} ซ้ำกับภารกิจ "${sortConflict.displayTitle}" (POS #${sortConflict.posMissionId}) กรุณาเลือกเลขลำดับอื่น`,
      );
    }
    const actorName = staff?.name ?? staff?.username ?? null;

    const record = await this.prisma.memberMissionDisplay.upsert({
      where: { posMissionId },
      create: {
        posMissionId,
        displayTitle: dto.displayTitle.trim(),
        description: dto.description?.trim() || null,
        rewardLabel: dto.rewardLabel.trim(),
        targetCount: dto.targetCount ?? 1,
        unitLabel: dto.unitLabel?.trim() || 'ชิ้น',
        demoCurrent: dto.demoCurrent ?? 0,
        category: dto.category ?? MissionDisplayCategory.SHOPPING,
        imageUrl: dto.imageUrl?.trim() || null,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
        updatedBy: actorName,
      },
      update: {
        displayTitle: dto.displayTitle.trim(),
        description: dto.description?.trim() || null,
        rewardLabel: dto.rewardLabel.trim(),
        ...(dto.targetCount !== undefined && { targetCount: dto.targetCount }),
        ...(dto.unitLabel !== undefined && {
          unitLabel: dto.unitLabel.trim() || 'ชิ้น',
        }),
        ...(dto.demoCurrent !== undefined && { demoCurrent: dto.demoCurrent }),
        ...(dto.category !== undefined && { category: dto.category }),
        imageUrl: dto.imageUrl?.trim() || null,
        ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        updatedBy: actorName,
      },
    });

    await this.auditLog.record({
      staff,
      action: existing ? 'UPDATE' : 'CREATE',
      entityType: 'member_mission_display',
      entityId: String(posMissionId),
      before: existing ?? undefined,
      after: record,
    });

    return record;
  }

  async remove(posMissionId: number, staff?: StaffActor) {
    const existing = await this.prisma.memberMissionDisplay.findUnique({
      where: { posMissionId },
    });
    if (!existing) {
      throw new NotFoundException('Mission display overlay not found');
    }

    await this.prisma.memberMissionDisplay.delete({ where: { posMissionId } });

    await this.auditLog.record({
      staff,
      action: 'DELETE',
      entityType: 'member_mission_display',
      entityId: String(posMissionId),
      before: existing,
    });

    return { deleted: true, posMissionId };
  }
}
