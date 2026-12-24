import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CmsNewsCategory } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditLogService } from '../admin-auth/audit-log.service.js';
import type { StaffActor } from '../admin-auth/staff-auth.types.js';
import {
  CreateCmsNewsDto,
  FindCmsNewsDto,
  UpdateCmsNewsDto,
} from './dto/cms-news.dto.js';

function slugifyNews(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0E00-\u0E7F]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `news-${Date.now()}`;
}

@Injectable()
export class CmsNewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  async findPublic(category?: CmsNewsCategory) {
    return this.prisma.cmsNews.findMany({
      where: {
        isActive: true,
        ...(category && { category }),
      },
      orderBy: [
        { isFeatured: 'desc' },
        { sortOrder: 'asc' },
        { publishedAt: 'desc' },
      ],
    });
  }

  async findAll(query: FindCmsNewsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where = {
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' as const } },
          { summary: { contains: search, mode: 'insensitive' as const } },
          { slug: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
      ...(query.category && { category: query.category }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
    };

    const [items, total] = await Promise.all([
      this.prisma.cmsNews.findMany({
        where,
        skip,
        take: limit,
        orderBy: [
          { isFeatured: 'desc' },
          { sortOrder: 'asc' },
          { publishedAt: 'desc' },
        ],
      }),
      this.prisma.cmsNews.count({ where }),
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
    const item = await this.prisma.cmsNews.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('News article not found');
    }
    return item;
  }

  private async assertUniqueSortOrder(sortOrder: number, excludeId?: string) {
    const conflict = await this.prisma.cmsNews.findFirst({
      where: {
        sortOrder,
        ...(excludeId && { id: { not: excludeId } }),
      },
      select: { id: true, title: true },
    });
    if (conflict) {
      throw new ConflictException(
        `ลำดับการเรียง ${sortOrder} ซ้ำกับข่าว "${conflict.title}" กรุณาเลือกเลขลำดับอื่น`,
      );
    }
  }

  async create(dto: CreateCmsNewsDto, staff?: StaffActor) {
    let slug = slugifyNews(dto.slug?.trim() || dto.title);
    const existingSlug = await this.prisma.cmsNews.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const sortOrder = dto.sortOrder ?? 0;
    await this.assertUniqueSortOrder(sortOrder);

    const actorName = staff?.name ?? staff?.username ?? null;
    const created = await this.prisma.cmsNews.create({
      data: {
        slug,
        title: dto.title.trim(),
        summary: dto.summary.trim(),
        content: dto.content?.trim() || null,
        category: dto.category ?? CmsNewsCategory.ANNOUNCEMENT,
        imageUrl: dto.imageUrl.trim(),
        readTimeLabel: dto.readTimeLabel?.trim() || 'อ่าน 2 นาที',
        publishedAt: dto.publishedAt ? new Date(dto.publishedAt) : new Date(),
        isFeatured: dto.isFeatured ?? false,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
        createdBy: actorName,
        updatedBy: actorName,
      },
    });

    await this.auditLog.record({
      staff,
      action: 'CREATE',
      entityType: 'cms_news',
      entityId: created.id,
      after: created,
    });

    return created;
  }

  async update(id: string, dto: UpdateCmsNewsDto, staff?: StaffActor) {
    const existing = await this.findOne(id);
    const normalizedSlug = dto.slug ? slugifyNews(dto.slug) : undefined;

    if (normalizedSlug && normalizedSlug !== existing.slug) {
      const conflict = await this.prisma.cmsNews.findUnique({
        where: { slug: normalizedSlug },
      });
      if (conflict) {
        throw new ConflictException('News slug already exists');
      }
    }

    if (dto.sortOrder !== undefined) {
      await this.assertUniqueSortOrder(dto.sortOrder, id);
    }

    const actorName = staff?.name ?? staff?.username ?? null;
    const updated = await this.prisma.cmsNews.update({
      where: { id },
      data: {
        ...(normalizedSlug !== undefined && { slug: normalizedSlug }),
        ...(dto.title !== undefined && { title: dto.title.trim() }),
        ...(dto.summary !== undefined && { summary: dto.summary.trim() }),
        ...(dto.content !== undefined && {
          content: dto.content ? dto.content.trim() : null,
        }),
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl.trim() }),
        ...(dto.readTimeLabel !== undefined && {
          readTimeLabel: dto.readTimeLabel ? dto.readTimeLabel.trim() : 'อ่าน 2 นาที',
        }),
        ...(dto.publishedAt !== undefined && {
          publishedAt: dto.publishedAt ? new Date(dto.publishedAt) : existing.publishedAt,
        }),
        ...(dto.isFeatured !== undefined && { isFeatured: dto.isFeatured }),
        ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        updatedBy: actorName,
      },
    });

    await this.auditLog.record({
      staff,
      action: 'UPDATE',
      entityType: 'cms_news',
      entityId: updated.id,
      before: existing,
      after: updated,
    });

    return updated;
  }

  async remove(id: string, staff?: StaffActor) {
    const existing = await this.findOne(id);
    await this.prisma.cmsNews.delete({ where: { id } });

    await this.auditLog.record({
      staff,
      action: 'DELETE',
      entityType: 'cms_news',
      entityId: id,
      before: existing,
    });

    return { deleted: true, id };
  }
}
