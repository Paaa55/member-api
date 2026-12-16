import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CouponDiscountType,
  CouponTriggerType,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditLogService } from '../admin-auth/audit-log.service.js';
import type { StaffActor } from '../admin-auth/staff-auth.types.js';
import {
  CreateCouponDto,
  FindCouponsDto,
  PublicCouponsQueryDto,
  UpdateCouponDto,
} from './dto/coupon.dto.js';

@Injectable()
export class CouponsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  async findPublic(query: PublicCouponsQueryDto) {
    const now = new Date();
    return this.prisma.coupon.findMany({
      where: {
        isActive: true,
        ...(query.triggerType && { triggerType: query.triggerType }),
        AND: [
          { OR: [{ startAt: null }, { startAt: { lte: now } }] },
          { OR: [{ endAt: null }, { endAt: { gte: now } }] },
        ],
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async findAll(query: FindCouponsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where = {
      ...(search && {
        OR: [
          { code: { contains: search, mode: 'insensitive' as const } },
          { posPromoCode: { contains: search, mode: 'insensitive' as const } },
          { title: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
      ...(query.triggerType && { triggerType: query.triggerType }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
    };

    const [items, total] = await Promise.all([
      this.prisma.coupon.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ updatedAt: 'desc' }],
      }),
      this.prisma.coupon.count({ where }),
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
    const coupon = await this.prisma.coupon.findUnique({ where: { id } });
    if (!coupon) {
      throw new NotFoundException('Coupon not found');
    }
    return coupon;
  }

  async create(dto: CreateCouponDto, staff?: StaffActor) {
    const normalizedCode = dto.code.trim().toUpperCase();
    const existing = await this.prisma.coupon.findUnique({
      where: { code: normalizedCode },
    });
    if (existing) {
      throw new ConflictException('Coupon code already exists');
    }

    const actorName = staff?.name ?? staff?.username ?? null;
    const created = await this.prisma.coupon.create({
      data: {
        code: normalizedCode,
        posPromoCode: dto.posPromoCode?.trim() || null,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        imageUrl: dto.imageUrl?.trim() || null,
        discountType: dto.discountType ?? CouponDiscountType.FIXED_AMOUNT,
        discountValue: dto.discountValue ?? 0,
        minSpend: dto.minSpend ?? 0,
        pointsCost: dto.pointsCost ?? 0,
        totalQuota: dto.totalQuota ?? null,
        perMemberLimit: dto.perMemberLimit ?? 1,
        triggerType: dto.triggerType ?? CouponTriggerType.MANUAL_CLAIM,
        branchCodes: dto.branchCodes ?? [],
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
      entityType: 'coupon',
      entityId: created.id,
      after: created,
    });

    return created;
  }

  async update(id: string, dto: UpdateCouponDto, staff?: StaffActor) {
    const existing = await this.findOne(id);
    const normalizedCode = dto.code ? dto.code.trim().toUpperCase() : undefined;

    if (normalizedCode && normalizedCode !== existing.code) {
      const conflict = await this.prisma.coupon.findUnique({
        where: { code: normalizedCode },
      });
      if (conflict) {
        throw new ConflictException('Coupon code already exists');
      }
    }

    const actorName = staff?.name ?? staff?.username ?? null;
    const updated = await this.prisma.coupon.update({
      where: { id },
      data: {
        ...(normalizedCode !== undefined && { code: normalizedCode }),
        ...(dto.posPromoCode !== undefined && {
          posPromoCode: dto.posPromoCode ? dto.posPromoCode.trim() : null,
        }),
        ...(dto.title !== undefined && { title: dto.title.trim() }),
        ...(dto.description !== undefined && {
          description: dto.description ? dto.description.trim() : null,
        }),
        ...(dto.imageUrl !== undefined && {
          imageUrl: dto.imageUrl ? dto.imageUrl.trim() : null,
        }),
        ...(dto.discountType !== undefined && { discountType: dto.discountType }),
        ...(dto.discountValue !== undefined && { discountValue: dto.discountValue }),
        ...(dto.minSpend !== undefined && { minSpend: dto.minSpend }),
        ...(dto.pointsCost !== undefined && { pointsCost: dto.pointsCost }),
        ...(dto.totalQuota !== undefined && { totalQuota: dto.totalQuota }),
        ...(dto.perMemberLimit !== undefined && {
          perMemberLimit: dto.perMemberLimit,
        }),
        ...(dto.triggerType !== undefined && { triggerType: dto.triggerType }),
        ...(dto.branchCodes !== undefined && { branchCodes: dto.branchCodes }),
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
      entityType: 'coupon',
      entityId: updated.id,
      before: existing,
      after: updated,
    });

    return updated;
  }

  async remove(id: string, staff?: StaffActor) {
    const existing = await this.findOne(id);
    await this.prisma.coupon.delete({ where: { id } });

    await this.auditLog.record({
      staff,
      action: 'DELETE',
      entityType: 'coupon',
      entityId: id,
      before: existing,
    });

    return { deleted: true, id };
  }
}
