import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateMemberDto } from './dto/create-member.dto.js';
import { UpdateMemberDto } from './dto/update-member.dto.js';
import { FindMembersDto } from './dto/find-members.dto.js';

@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createMemberDto: CreateMemberDto) {
    const { name, lineUserId, phone } = createMemberDto;

    // ต้องมี LINE User ID หรือเบอร์โทรศัพท์อย่างน้อยหนึ่งอย่าง
    if (!lineUserId && !phone) {
      throw new BadRequestException('LINE User ID or phone number is required');
    }

    // ตรวจสอบ LINE User ID ซ้ำ
    if (lineUserId) {
      const existingLine = await this.prisma.member.findUnique({
        where: { lineUserId },
      });

      if (existingLine) {
        throw new ConflictException('LINE account already registered');
      }
    }

    // ตรวจสอบเบอร์โทรศัพท์ซ้ำ
    if (phone) {
      const existingPhone = await this.prisma.member.findUnique({
        where: { phone },
      });

      if (existingPhone) {
        throw new ConflictException('Phone number already registered');
      }
    }

    // บันทึกสมาชิกลง Database
    return this.prisma.member.create({
      data: {
        name,
        lineUserId,
        phone,
      },
    });
  }

  async findAll(query: FindMembersDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const search = query.search?.trim();

    const skip = (page - 1) * limit;

    const where = {
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { phone: { contains: search } },
          { memberCode: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
      ...(query.status && {
        status: query.status,
      }),
    };

    const [members, total] = await Promise.all([
      this.prisma.member.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
        select: {
          id: true,
          memberCode: true,
          name: true,
          birthDate: true,
          homeBranchCode: true,
          currentPoints: true,
          status: true,
          createdAt: true,
        },
      }),

      this.prisma.member.count({ where }),
    ]);

    return {
      data: members,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const member = await this.prisma.member.findUnique({
      where: { id },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    return member;
  }

  async update(id: string, updateMemberDto: UpdateMemberDto) {
    // ตรวจสอบก่อนว่ามีสมาชิกนี้อยู่จริง
    await this.findOne(id);

    // เตรียมข้อมูลสำหรับ Update
    const data = {
      ...updateMemberDto,
      ...(updateMemberDto.birthDate && {
        birthDate: new Date(updateMemberDto.birthDate),
      }),
    };

    // บันทึกข้อมูลลง Database
    return this.prisma.member.update({
      where: { id },
      data,
    });
  }
}
