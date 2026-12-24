import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { RetailBlockSection } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditLogService } from '../admin-auth/audit-log.service.js';
import type { StaffActor } from '../admin-auth/staff-auth.types.js';
import {
  CreateCmsRetailBlockDto,
  FindCmsRetailBlocksDto,
  UpdateCmsRetailBlockDto,
} from './dto/cms-retail-block.dto.js';

@Injectable()
export class CmsRetailBlocksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  async findPublic(section?: RetailBlockSection) {
    const now = new Date();
    return this.prisma.cmsRetailBlock.findMany({
      where: {
        isActive: true,
        ...(section && { section }),
        AND: [
          { OR: [{ startAt: null }, { startAt: { lte: now } }] },
          { OR: [{ endAt: null }, { endAt: { gte: now } }] },
        ],
      },
      orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findAll(query: FindCmsRetailBlocksDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where = {
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' as const } },
          { subtitle: { contains: search, mode: 'insensitive' as const } },
          { badge: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
      ...(query.section && { section: query.section }),
      ...(query.placement && { placement: query.placement }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
    };

    const [items, total] = await Promise.all([
      this.prisma.cmsRetailBlock.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }, { updatedAt: 'desc' }],
      }),
      this.prisma.cmsRetailBlock.count({ where }),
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
    const block = await this.prisma.cmsRetailBlock.findUnique({ where: { id } });
    if (!block) {
      throw new NotFoundException('Retail block not found');
    }
    return block;
  }

  private async assertUniqueSortOrder(
    section: RetailBlockSection,
    placement: string,
    sortOrder: number,
    excludeId?: string,
  ) {
    const conflict = await this.prisma.cmsRetailBlock.findFirst({
      where: {
        section,
        placement,
        sortOrder,
        ...(excludeId && { id: { not: excludeId } }),
      },
      select: { id: true, title: true },
    });
    if (conflict) {
      throw new ConflictException(
        `ลำดับการเรียง ${sortOrder} ซ้ำกับรายการ "${conflict.title}" ในโซนนี้ กรุณาเลือกเลขลำดับอื่น`,
      );
    }
  }

  async create(dto: CreateCmsRetailBlockDto, staff?: StaffActor) {
    const normalizedPlacement = dto.placement?.trim().toUpperCase() || 'DEFAULT';
    const sortOrder = dto.sortOrder ?? 0;
    await this.assertUniqueSortOrder(dto.section, normalizedPlacement, sortOrder);
    const actorName = staff?.name ?? staff?.username ?? null;
    const created = await this.prisma.cmsRetailBlock.create({
      data: {
        section: dto.section,
        placement: dto.placement?.trim().toUpperCase() || 'DEFAULT',
        badge: dto.badge?.trim() || null,
        title: dto.title.trim(),
        subtitle: dto.subtitle?.trim() || null,
        imageUrl: dto.imageUrl?.trim() || null,
        linkUrl: dto.linkUrl?.trim() || null,
        sortOrder: dto.sortOrder ?? 0,
        startAt: dto.startAt ? new Date(dto.startAt) : null,
        endAt: dto.endAt ? new Date(dto.endAt) : null,
        isActive: dto.isActive ?? true,
        createdBy: actorName,
        updatedBy: actorName,
      },
    });

    await this.auditLog.record({
      staff,
      action: 'CREATE',
      entityType: 'cms_retail_block',
      entityId: created.id,
      after: created,
    });

    return created;
  }

  async update(id: string, dto: UpdateCmsRetailBlockDto, staff?: StaffActor) {
    const existing = await this.findOne(id);
    if (
      dto.sortOrder !== undefined ||
      dto.section !== undefined ||
      dto.placement !== undefined
    ) {
      const nextPlacement =
        dto.placement !== undefined
          ? dto.placement.trim().toUpperCase() || 'DEFAULT'
          : existing.placement;
      await this.assertUniqueSortOrder(
        dto.section ?? existing.section,
        nextPlacement,
        dto.sortOrder ?? existing.sortOrder,
        id,
      );
    }
    const actorName = staff?.name ?? staff?.username ?? null;

    const updated = await this.prisma.cmsRetailBlock.update({
      where: { id },
      data: {
        ...(dto.section !== undefined && { section: dto.section }),
        ...(dto.placement !== undefined && {
          placement: dto.placement.trim().toUpperCase() || 'DEFAULT',
        }),
        ...(dto.badge !== undefined && {
          badge: dto.badge ? dto.badge.trim() : null,
        }),
        ...(dto.title !== undefined && { title: dto.title.trim() }),
        ...(dto.subtitle !== undefined && {
          subtitle: dto.subtitle ? dto.subtitle.trim() : null,
        }),
        ...(dto.imageUrl !== undefined && {
          imageUrl: dto.imageUrl ? dto.imageUrl.trim() : null,
        }),
        ...(dto.linkUrl !== undefined && {
          linkUrl: dto.linkUrl ? dto.linkUrl.trim() : null,
        }),
        ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
        ...(dto.startAt !== undefined && {
          startAt: dto.startAt ? new Date(dto.startAt) : null,
        }),
        ...(dto.endAt !== undefined && {
          endAt: dto.endAt ? new Date(dto.endAt) : null,
        }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        updatedBy: actorName,
      },
    });

    await this.auditLog.record({
      staff,
      action: 'UPDATE',
      entityType: 'cms_retail_block',
      entityId: updated.id,
      before: existing,
      after: updated,
    });

    return updated;
  }

  async remove(id: string, staff?: StaffActor) {
    const existing = await this.findOne(id);
    await this.prisma.cmsRetailBlock.delete({ where: { id } });

    await this.auditLog.record({
      staff,
      action: 'DELETE',
      entityType: 'cms_retail_block',
      entityId: id,
      before: existing,
    });

    return { deleted: true, id };
  }
}
