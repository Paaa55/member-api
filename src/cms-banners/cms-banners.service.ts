import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CmsBannerSlot, CmsChannel } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditLogService } from '../admin-auth/audit-log.service.js';
import type { StaffActor } from '../admin-auth/staff-auth.types.js';
import {
  CreateBannerDto,
  FindBannersDto,
  PublicBannersQueryDto,
  UpdateBannerDto,
} from './dto/banner.dto.js';

@Injectable()
export class CmsBannersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  async findPublic(query: PublicBannersQueryDto) {
    const now = new Date();
    const channels =
      query.channel && query.channel !== CmsChannel.BOTH
        ? [query.channel, CmsChannel.BOTH]
        : undefined;

    return this.prisma.cmsBanner.findMany({
      where: {
        isActive: true,
        ...(channels && { channel: { in: channels } }),
        ...(query.slot && { slot: query.slot }),
        AND: [
          { OR: [{ startAt: null }, { startAt: { lte: now } }] },
          { OR: [{ endAt: null }, { endAt: { gte: now } }] },
        ],
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findAll(query: FindBannersDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where = {
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' as const } },
          { subtitle: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
      ...(query.channel && { channel: query.channel }),
      ...(query.slot && { slot: query.slot }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
    };

    const [items, total] = await Promise.all([
      this.prisma.cmsBanner.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
      }),
      this.prisma.cmsBanner.count({ where }),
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
    const banner = await this.prisma.cmsBanner.findUnique({ where: { id } });
    if (!banner) {
      throw new NotFoundException('Banner not found');
    }
    return banner;
  }

  private async assertUniqueSortOrder(
    slot: CmsBannerSlot,
    sortOrder: number,
    excludeId?: string,
  ) {
    const conflict = await this.prisma.cmsBanner.findFirst({
      where: {
        slot,
        sortOrder,
        ...(excludeId && { id: { not: excludeId } }),
      },
      select: { id: true, title: true },
    });
    if (conflict) {
      throw new ConflictException(
        `ลำดับการเรียง ${sortOrder} ซ้ำกับแบนเนอร์ "${conflict.title}" กรุณาเลือกเลขลำดับอื่น`,
      );
    }
  }

  async create(dto: CreateBannerDto, staff?: StaffActor) {
    const slot = dto.slot ?? CmsBannerSlot.HERO;
    const sortOrder = dto.sortOrder ?? 0;
    await this.assertUniqueSortOrder(slot, sortOrder);
    const actorName = staff?.name ?? staff?.username ?? null;
    const created = await this.prisma.cmsBanner.create({
      data: {
        title: dto.title.trim(),
        subtitle: dto.subtitle?.trim() || null,
        channel: dto.channel ?? CmsChannel.BOTH,
        slot,
        desktopImageUrl: dto.desktopImageUrl.trim(),
        mobileImageUrl: dto.mobileImageUrl?.trim() || null,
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
      entityType: 'cms_banner',
      entityId: created.id,
      after: created,
    });

    return created;
  }

  async update(id: string, dto: UpdateBannerDto, staff?: StaffActor) {
    const existing = await this.findOne(id);
    if (dto.sortOrder !== undefined || dto.slot !== undefined) {
      await this.assertUniqueSortOrder(
        dto.slot ?? existing.slot,
        dto.sortOrder ?? existing.sortOrder,
        id,
      );
    }
    const actorName = staff?.name ?? staff?.username ?? null;

    const updated = await this.prisma.cmsBanner.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title.trim() }),
        ...(dto.subtitle !== undefined && {
          subtitle: dto.subtitle ? dto.subtitle.trim() : null,
        }),
        ...(dto.channel !== undefined && { channel: dto.channel }),
        ...(dto.slot !== undefined && { slot: dto.slot }),
        ...(dto.desktopImageUrl !== undefined && {
          desktopImageUrl: dto.desktopImageUrl.trim(),
        }),
        ...(dto.mobileImageUrl !== undefined && {
          mobileImageUrl: dto.mobileImageUrl ? dto.mobileImageUrl.trim() : null,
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
      entityType: 'cms_banner',
      entityId: updated.id,
      before: existing,
      after: updated,
    });

    return updated;
  }

  async remove(id: string, staff?: StaffActor) {
    const existing = await this.findOne(id);
    await this.prisma.cmsBanner.delete({ where: { id } });

    await this.auditLog.record({
      staff,
      action: 'DELETE',
      entityType: 'cms_banner',
      entityId: id,
      before: existing,
    });

    return { deleted: true, id };
  }
}
