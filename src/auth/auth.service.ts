import {
  Injectable,
  UnauthorizedException,
  BadGatewayException,
  BadRequestException,
  HttpException,
  HttpStatus,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'crypto';
import { VerifyOtpDto } from './dto/verify-otp.dto.js';
import { OtpPurpose, RequestOtpDto } from './dto/request-otp.dto.js';
import { RegisterLineDto } from './dto/register-line.dto.js';
import { RegisterPhoneDto } from './dto/register-phone.dto.js';

interface LineVerifyResponse {
  iss: string;
  sub: string;
  aud: string;
  exp: number;
  iat: number;
  name?: string;
  picture?: string;
  email?: string;
}

interface RegistrationTokenPayload {
  purpose: 'member-registration';
  lineUserId: string;
  name: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async loginWithLine(idToken: string) {
    const channelId = process.env.LINE_CHANNEL_ID;

    if (!channelId) {
      throw new Error('LINE_CHANNEL_ID is not configured');
    }

    // 1. ส่ง ID Token ไปตรวจสอบกับ LINE
    const body = new URLSearchParams({
      id_token: idToken,
      client_id: channelId,
    });

    let response: Response;

    try {
      response = await fetch('https://api.line.me/oauth2/v2.1/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      });
    } catch {
      throw new BadGatewayException(
        'Unable to connect to LINE verification service',
      );
    }

    // 2. ตรวจสอบผลจาก LINE
    if (!response.ok) {
      throw new UnauthorizedException('Invalid LINE ID Token');
    }

    const lineProfile = (await response.json()) as LineVerifyResponse;

    if (
      lineProfile.iss !== 'https://access.line.me' ||
      lineProfile.aud !== channelId ||
      !lineProfile.sub
    ) {
      throw new UnauthorizedException('Invalid LINE identity');
    }

    // 3. ค้นหาสมาชิกที่ผูก LINE นี้ไว้แล้ว
    const member = await this.prisma.member.findUnique({
      where: {
        lineUserId: lineProfile.sub,
      },
      select: {
        id: true,
        memberCode: true,
        name: true,
        lineUserId: true,
        currentPoints: true,
        status: true,
        createdAt: true,
      },
    });

    // 4. ถ้าพบสมาชิก ให้เข้าสู่ระบบ
    if (member) {
      if (member.status !== 'ACTIVE') {
        throw new ForbiddenException('Member account is not active');
      }

      const accessToken = await this.jwtService.signAsync({
        sub: member.id,
        lineUserId: lineProfile.sub,
        tokenType: 'access',
      });

      return {
        isRegistered: true,
        accessToken,
        tokenType: 'Bearer',
        expiresIn: '15m',
        member,
      };
    }

    // 5. ถ้ายังไม่มีสมาชิก ให้ออก Registration Token ชั่วคราว
    const registrationToken = await this.jwtService.signAsync(
      {
        purpose: 'member-registration',
        lineUserId: lineProfile.sub,
        name: lineProfile.name || 'LINE Member',
      },
      {
        expiresIn: '10m',
      },
    );

    return {
      isRegistered: false,
      registrationToken,
      tokenType: 'Registration',
      expiresIn: '10m',
      lineProfile: {
        name: lineProfile.name || 'LINE Member',
        picture: lineProfile.picture || null,
      },
      nextStep: 'COMPLETE_REGISTRATION',
    };
  }

  // ใช้ดึงข้อมูลสมาชิกจาก JWT
  async getMe(memberId: string) {
    const member = await this.prisma.member.findUnique({
      where: {
        id: memberId,
      },
      select: {
        id: true,
        memberCode: true,
        name: true,
        lineUserId: true,
        phone: true,
        birthDate: true,
        homeBranchCode: true,
        currentPoints: true,
        status: true,
        createdAt: true,
      },
    });

    if (!member) {
      throw new UnauthorizedException('Member account not found');
    }

    return member;
  }

  private getOtpSecret(): string {
    const secret = process.env.OTP_SECRET;

    if (!secret || secret.length < 32) {
      throw new Error(
        'OTP_SECRET must be configured with at least 32 characters',
      );
    }

    return secret;
  }

  private hashOtp(challengeId: string, code: string): string {
    return createHmac('sha256', this.getOtpSecret())
      .update(`${challengeId}:${code}`)
      .digest('hex');
  }

  async requestOtp(dto: RequestOtpDto) {
    const now = new Date();

    // จำกัดการขอ OTP: เบอร์เดิมต้องรออย่างน้อย 60 วินาที
    const recentChallenge = await this.prisma.otpChallenge.findFirst({
      where: {
        phone: dto.phone,
        purpose: dto.purpose,
        createdAt: {
          gte: new Date(now.getTime() - 60_000),
        },
      },
    });

    if (recentChallenge) {
      throw new HttpException(
        'Please wait before requesting another OTP',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // ยกเลิก OTP เก่าที่ยังไม่ผ่านการยืนยัน
    await this.prisma.otpChallenge.updateMany({
      where: {
        phone: dto.phone,
        purpose: dto.purpose,
        verifiedAt: null,
        consumedAt: null,
      },
      data: {
        consumedAt: now,
      },
    });

    const challengeId = randomUUID();
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');

    const codeHash = this.hashOtp(challengeId, code);

    await this.prisma.otpChallenge.create({
      data: {
        id: challengeId,
        phone: dto.phone,
        purpose: dto.purpose,
        codeHash,
        expiresAt: new Date(now.getTime() + 5 * 60_000),
      },
    });

    // Demo เท่านั้น: แสดง OTP ใน Terminal ของ Backend
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEMO OTP] ${dto.phone}: ${code}`);
    }

    return {
      message: 'OTP created successfully',
      challengeId,
      expiresInSeconds: 300,
    };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const challenge = await this.prisma.otpChallenge.findUnique({
      where: {
        id: dto.challengeId,
      },
    });

    if (!challenge || challenge.phone !== dto.phone) {
      throw new BadRequestException('Invalid OTP challenge');
    }

    if (challenge.consumedAt || challenge.verifiedAt) {
      throw new BadRequestException('OTP has already been used');
    }

    if (challenge.expiresAt <= new Date()) {
      await this.prisma.otpChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: new Date() },
      });

      throw new BadRequestException('OTP has expired');
    }

    if (challenge.attempts >= 5) {
      throw new BadRequestException('Maximum OTP attempts exceeded');
    }

    const expectedHash = Buffer.from(challenge.codeHash, 'hex');
    const actualHash = Buffer.from(this.hashOtp(challenge.id, dto.code), 'hex');

    const isValid =
      expectedHash.length === actualHash.length &&
      timingSafeEqual(expectedHash, actualHash);

    if (!isValid) {
      const nextAttempts = challenge.attempts + 1;

      await this.prisma.otpChallenge.update({
        where: { id: challenge.id },
        data: {
          attempts: { increment: 1 },
          ...(nextAttempts >= 5 ? { consumedAt: new Date() } : {}),
        },
      });

      throw new BadRequestException(
        nextAttempts >= 5
          ? 'Maximum OTP attempts exceeded'
          : 'Invalid OTP code',
      );
    }

    await this.prisma.otpChallenge.update({
      where: { id: challenge.id },
      data: {
        verifiedAt: new Date(),
      },
    });

    return {
      message: 'Phone number verified successfully',
      verified: true,
      challengeId: challenge.id,
      purpose: challenge.purpose,
    };
  }

  private async createMemberSession(member: {
    id: string;
    lineUserId: string | null;
  }) {
    const accessToken = await this.jwtService.signAsync({
      sub: member.id,
      lineUserId: member.lineUserId,
      tokenType: 'access',
    });

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: '15m',
    };
  }

  async registerWithLine(dto: RegisterLineDto) {
    let payload: RegistrationTokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<RegistrationTokenPayload>(
        dto.registrationToken,
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired registration token');
    }

    if (payload.purpose !== 'member-registration' || !payload.lineUserId) {
      throw new UnauthorizedException('Invalid registration token');
    }

    const now = new Date();

    const member = await this.prisma.$transaction(async (tx) => {
      // ใช้ OTP ที่ Verify ผ่านแล้วได้เพียงครั้งเดียว
      const consumed = await tx.otpChallenge.updateMany({
        where: {
          id: dto.challengeId,
          phone: dto.phone,
          purpose: OtpPurpose.PHONE_REGISTRATION,
          verifiedAt: { not: null },
          consumedAt: null,
          expiresAt: { gt: now },
        },
        data: {
          consumedAt: now,
        },
      });

      if (consumed.count !== 1) {
        throw new BadRequestException(
          'Phone verification is invalid, expired, or already used',
        );
      }

      // ป้องกัน LINE เดียวกันถูกผูกกับสมาชิกอื่น
      const existingLine = await tx.member.findUnique({
        where: { lineUserId: payload.lineUserId },
      });

      if (existingLine) {
        throw new ConflictException('LINE account already registered');
      }

      // หากเบอร์นี้มีสมาชิกอยู่แล้ว ให้ผูก LINE กับบัญชีเดิม
      // รองรับทั้ง E.164 (+66...) และรูปแบบ 0... เดิมในฐานข้อมูล
      const localPhone = dto.phone.startsWith('+66')
        ? '0' + dto.phone.slice(3)
        : dto.phone;

      const existingPhone = await tx.member.findFirst({
        where: {
          OR: [{ phone: dto.phone }, { phone: localPhone }],
        },
      });

      if (existingPhone) {
        if (existingPhone.lineUserId) {
          throw new ConflictException(
            'Phone number is already linked to another LINE account',
          );
        }

        return tx.member.update({
          where: { id: existingPhone.id },
          data: {
            lineUserId: payload.lineUserId,
            phone: dto.phone,
            phoneVerifiedAt: now,
          },
          select: {
            id: true,
            memberCode: true,
            name: true,
            lineUserId: true,
            phone: true,
            currentPoints: true,
            status: true,
          },
        });
      }

      // ไม่มีสมาชิกเดิม จึงสร้างบัญชีใหม่
      return tx.member.create({
        data: {
          lineUserId: payload.lineUserId,
          phone: dto.phone,
          phoneVerifiedAt: now,
          name: dto.name.trim(),
          birthDate: dto.birthDate ? new Date(dto.birthDate) : undefined,
          homeBranchCode: dto.homeBranchCode,
        },
        select: {
          id: true,
          memberCode: true,
          name: true,
          lineUserId: true,
          phone: true,
          currentPoints: true,
          status: true,
        },
      });
    });

    if (member.status !== 'ACTIVE') {
      throw new ForbiddenException('Member account is not active');
    }

    const session = await this.createMemberSession(member);

    return {
      message: 'Member registration completed',
      isRegistered: true,
      ...session,
      member,
    };
  }

  async registerWithPhone(dto: RegisterPhoneDto) {
    const now = new Date();

    const member = await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.otpChallenge.updateMany({
        where: {
          id: dto.challengeId,
          phone: dto.phone,
          purpose: OtpPurpose.PHONE_REGISTRATION,
          verifiedAt: { not: null },
          consumedAt: null,
          expiresAt: { gt: now },
        },
        data: {
          consumedAt: now,
        },
      });

      if (consumed.count !== 1) {
        throw new BadRequestException(
          'Phone verification is invalid, expired, or already used',
        );
      }

      const localPhone = dto.phone.startsWith('+66')
        ? '0' + dto.phone.slice(3)
        : dto.phone;

      const existingPhone = await tx.member.findFirst({
        where: {
          OR: [{ phone: dto.phone }, { phone: localPhone }],
        },
      });

      if (existingPhone) {
        throw new ConflictException('Phone number already registered');
      }

      return tx.member.create({
        data: {
          phone: dto.phone,
          phoneVerifiedAt: now,
          name: dto.name.trim(),
          birthDate: dto.birthDate ? new Date(dto.birthDate) : undefined,
          homeBranchCode: dto.homeBranchCode,
        },
        select: {
          id: true,
          memberCode: true,
          name: true,
          lineUserId: true,
          phone: true,
          currentPoints: true,
          status: true,
        },
      });
    });

    const session = await this.createMemberSession(member);

    return {
      message: 'Member registration completed',
      isRegistered: true,
      ...session,
      member,
    };
  }
}
