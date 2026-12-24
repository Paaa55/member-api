import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CmsChannel } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditLogService } from '../admin-auth/audit-log.service.js';
import type { StaffActor } from '../admin-auth/staff-auth.types.js';
import {
  CreatePromotionDto,
  FindPromotionsDto,
  PublicPromotionsQueryDto,
  UpdatePromotionDto,
} from './dto/promotion.dto.js';

@Injectable()
export class CmsPromotionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  async findPublic(query: PublicPromotionsQueryDto) {
    const now = new Date();
    const channels =
      query.channel && query.channel !== CmsChannel.BOTH
        ? [query.channel, CmsChannel.BOTH]
        : undefined;

    return this.prisma.cmsPromotion.findMany({
      where: {
        isActive: true,
        ...(channels && { channel: { in: channels } }),
        ...(query.featured !== undefined && { isFeatured: query.featured }),
        AND: [
          { OR: [{ startAt: null }, { startAt: { lte: now } }] },
          { OR: [{ endAt: null }, { endAt: { gte: now } }] },
        ],
      },
      orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findAll(query: FindPromotionsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where = {
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' as const } },
          { slug: { contains: search, mode: 'insensitive' as const } },
          { badge: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
      ...(query.channel && { channel: query.channel }),
      ...(query.isFeatured !== undefined && { isFeatured: query.isFeatured }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
    };

    const [items, total] = await Promise.all([
      this.prisma.cmsPromotion.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
      }),
      this.prisma.cmsPromotion.count({ where }),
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
    const promotion = await this.prisma.cmsPromotion.findUnique({ where: { id } });
    if (!promotion) {
      throw new NotFoundException('Promotion not found');
    }
    return promotion;
  }

  private async assertUniqueSortOrder(sortOrder: number, excludeId?: string) {
    const conflict = await this.prisma.cmsPromotion.findFirst({
      where: {
        sortOrder,
        ...(excludeId && { id: { not: excludeId } }),
      },
      select: { id: true, title: true },
    });
    if (conflict) {
      throw new ConflictException(
        `ลำดับการเรียง ${sortOrder} ซ้ำกับโปรโมชั่น "${conflict.title}" กรุณาเลือกเลขลำดับอื่น`,
      );
    }
  }

  private async resolveUniqueSlug(rawSlug?: string, title?: string): Promise<string> {
    const explicit = rawSlug?.trim().toLowerCase();
    if (explicit) {
      const existingSlug = await this.prisma.cmsPromotion.findUnique({
        where: { slug: explicit },
      });
      if (existingSlug) {
        throw new ConflictException('Promotion slug already exists');
      }
      return explicit;
    }

    const asciiPart = (title ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    const now = new Date();
    const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const base = asciiPart ? `${asciiPart}-${ymd}` : `promo-${ymd}`;

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const suffix = Math.random().toString(36).slice(2, 6);
      const candidate = `${base}-${suffix}`;
      const exists = await this.prisma.cmsPromotion.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      if (!exists) return candidate;
    }

    return `${base}-${Date.now().toString(36)}`;
  }

  async create(dto: CreatePromotionDto, staff?: StaffActor) {
    const normalizedSlug = await this.resolveUniqueSlug(dto.slug, dto.title);

    const sortOrder = dto.sortOrder ?? 0;
    await this.assertUniqueSortOrder(sortOrder);

    const actorName = staff?.name ?? staff?.username ?? null;
    const created = await this.prisma.cmsPromotion.create({
      data: {
        slug: normalizedSlug,
        title: dto.title.trim(),
        summary: dto.summary?.trim() || null,
        description: dto.description?.trim() || null,
        imageUrl: dto.imageUrl.trim(),
        badge: dto.badge?.trim() || null,
        channel: dto.channel ?? CmsChannel.BOTH,
        branchCodes: dto.branchCodes ?? [],
        startAt: dto.startAt ? new Date(dto.startAt) : null,
        endAt: dto.endAt ? new Date(dto.endAt) : null,
        sortOrder: dto.sortOrder ?? 0,
        isFeatured: dto.isFeatured ?? false,
        isActive: dto.isActive ?? true,
        createdBy: actorName,
        updatedBy: actorName,
      },
    });

    await this.auditLog.record({
      staff,
      action: 'CREATE',
      entityType: 'cms_promotion',
      entityId: created.id,
      after: created,
    });

    return created;
  }

  async update(id: string, dto: UpdatePromotionDto, staff?: StaffActor) {
    const existing = await this.findOne(id);
    const normalizedSlug = dto.slug ? dto.slug.trim().toLowerCase() : undefined;

    if (normalizedSlug && normalizedSlug !== existing.slug) {
      const conflict = await this.prisma.cmsPromotion.findUnique({
        where: { slug: normalizedSlug },
      });
      if (conflict) {
        throw new ConflictException('Promotion slug already exists');
      }
    }

    if (dto.sortOrder !== undefined) {
      await this.assertUniqueSortOrder(dto.sortOrder, id);
    }

    const actorName = staff?.name ?? staff?.username ?? null;
    const updated = await this.prisma.cmsPromotion.update({
      where: { id },
      data: {
        ...(normalizedSlug !== undefined && { slug: normalizedSlug }),
        ...(dto.title !== undefined && { title: dto.title.trim() }),
        ...(dto.summary !== undefined && {
          summary: dto.summary ? dto.summary.trim() : null,
        }),
        ...(dto.description !== undefined && {
          description: dto.description ? dto.description.trim() : null,
        }),
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl.trim() }),
        ...(dto.badge !== undefined && {
          badge: dto.badge ? dto.badge.trim() : null,
        }),
        ...(dto.channel !== undefined && { channel: dto.channel }),
        ...(dto.branchCodes !== undefined && { branchCodes: dto.branchCodes }),
        ...(dto.startAt !== undefined && {
          startAt: dto.startAt ? new Date(dto.startAt) : null,
        }),
        ...(dto.endAt !== undefined && {
          endAt: dto.endAt ? new Date(dto.endAt) : null,
        }),
        ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
        ...(dto.isFeatured !== undefined && { isFeatured: dto.isFeatured }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        updatedBy: actorName,
      },
    });

    await this.auditLog.record({
      staff,
      action: 'UPDATE',
      entityType: 'cms_promotion',
      entityId: updated.id,
      before: existing,
      after: updated,
    });

    return updated;
  }

  async remove(id: string, staff?: StaffActor) {
    const existing = await this.findOne(id);
    await this.prisma.cmsPromotion.delete({ where: { id } });

    await this.auditLog.record({
      staff,
      action: 'DELETE',
      entityType: 'cms_promotion',
      entityId: id,
      before: existing,
    });

    return { deleted: true, id };
  }
}
