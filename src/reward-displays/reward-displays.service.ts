import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditLogService } from '../admin-auth/audit-log.service.js';
import type { StaffActor } from '../admin-auth/staff-auth.types.js';
import {
  CreateRewardDisplayDto,
  FindRewardDisplaysDto,
  UpdateRewardDisplayDto,
} from './dto/reward-display.dto.js';

@Injectable()
export class RewardDisplaysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  async findPublic() {
    const now = new Date();
    return this.prisma.memberRewardDisplay.findMany({
      where: {
        isActive: true,
        AND: [
          { OR: [{ startAt: null }, { startAt: { lte: now } }] },
          { OR: [{ endAt: null }, { endAt: { gte: now } }] },
        ],
      },
      orderBy: [{ sortOrder: 'asc' }, { pointsCost: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findAll(query: FindRewardDisplaysDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where = {
      ...(search && {
        OR: [
          { posItemCode: { contains: search, mode: 'insensitive' as const } },
          { title: { contains: search, mode: 'insensitive' as const } },
          { tag: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
    };

    const [items, total] = await Promise.all([
      this.prisma.memberRewardDisplay.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
      }),
      this.prisma.memberRewardDisplay.count({ where }),
    ]);

    return {
      data: items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const reward = await this.prisma.memberRewardDisplay.findUnique({
      where: { id },
    });
    if (!reward) {
      throw new NotFoundException('Reward display item not found');
    }
    return reward;
  }

  private async assertUniqueSortOrder(sortOrder: number, excludeId?: string) {
    const conflict = await this.prisma.memberRewardDisplay.findFirst({
      where: {
        sortOrder,
        ...(excludeId && { id: { not: excludeId } }),
      },
      select: { id: true, title: true },
    });
    if (conflict) {
      throw new ConflictException(
        `ลำดับการเรียง ${sortOrder} ซ้ำกับของรางวัล "${conflict.title}" กรุณาเลือกเลขลำดับอื่น`,
      );
    }
  }

  async create(dto: CreateRewardDisplayDto, staff?: StaffActor) {
    const normalizedCode = dto.posItemCode.trim();
    const existing = await this.prisma.memberRewardDisplay.findUnique({
      where: { posItemCode: normalizedCode },
    });
    if (existing) {
      throw new ConflictException('POS item / reward code already exists');
    }

    const sortOrder = dto.sortOrder ?? 0;
    await this.assertUniqueSortOrder(sortOrder);

    const actorName = staff?.name ?? staff?.username ?? null;
    const created = await this.prisma.memberRewardDisplay.create({
      data: {
        posItemCode: normalizedCode,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        tag: dto.tag?.trim() || null,
        imageUrl: dto.imageUrl.trim(),
        pointsCost: dto.pointsCost,
        stockQty: dto.stockQty ?? null,
        branchCodes: dto.branchCodes ?? [],
        startAt: dto.startAt ? new Date(dto.startAt) : null,
        endAt: dto.endAt ? new Date(dto.endAt) : null,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
        createdBy: actorName,
        updatedBy: actorName,
      },
    });

    await this.auditLog.record({
      staff,
      action: 'CREATE',
      entityType: 'member_reward_display',
      entityId: created.id,
      after: created,
    });

    return created;
  }

  async update(id: string, dto: UpdateRewardDisplayDto, staff?: StaffActor) {
    const existing = await this.findOne(id);
    const normalizedCode = dto.posItemCode?.trim();

    if (normalizedCode && normalizedCode !== existing.posItemCode) {
      const conflict = await this.prisma.memberRewardDisplay.findUnique({
        where: { posItemCode: normalizedCode },
      });
      if (conflict) {
        throw new ConflictException('POS item / reward code already exists');
      }
    }

    if (dto.sortOrder !== undefined) {
      await this.assertUniqueSortOrder(dto.sortOrder, id);
    }

    const actorName = staff?.name ?? staff?.username ?? null;
    const updated = await this.prisma.memberRewardDisplay.update({
      where: { id },
      data: {
        ...(normalizedCode !== undefined && { posItemCode: normalizedCode }),
        ...(dto.title !== undefined && { title: dto.title.trim() }),
        ...(dto.description !== undefined && {
          description: dto.description ? dto.description.trim() : null,
        }),
        ...(dto.tag !== undefined && {
          tag: dto.tag ? dto.tag.trim() : null,
        }),
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl.trim() }),
        ...(dto.pointsCost !== undefined && { pointsCost: dto.pointsCost }),
        ...(dto.stockQty !== undefined && { stockQty: dto.stockQty }),
        ...(dto.branchCodes !== undefined && { branchCodes: dto.branchCodes }),
        ...(dto.startAt !== undefined && {
          startAt: dto.startAt ? new Date(dto.startAt) : null,
        }),
        ...(dto.endAt !== undefined && {
          endAt: dto.endAt ? new Date(dto.endAt) : null,
        }),
        ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        updatedBy: actorName,
      },
    });

    await this.auditLog.record({
      staff,
      action: 'UPDATE',
      entityType: 'member_reward_display',
      entityId: updated.id,
      before: existing,
      after: updated,
    });

    return updated;
  }

  async remove(id: string, staff?: StaffActor) {
    const existing = await this.findOne(id);
    await this.prisma.memberRewardDisplay.delete({ where: { id } });

    await this.auditLog.record({
      staff,
      action: 'DELETE',
      entityType: 'member_reward_display',
      entityId: id,
      before: existing,
    });

    return { deleted: true, id };
  }
}
