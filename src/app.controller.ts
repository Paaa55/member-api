import { Controller, Get } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service.js';

@Controller('health')
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  checkHealth() {
    return {
      status: 'OK',
      message: 'Retail Member API is running',
      timestamp: new Date(),
    };
  }

  @Get('database')
  async checkDatabase() {
    await this.prisma.$queryRaw`SELECT 1`;

    return {
      status: 'OK',
      message: 'PostgreSQL connected successfully',
    };
  }
}
