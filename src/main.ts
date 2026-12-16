
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const extraOrigins = (process.env.CORS_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const allowedOrigins = Array.from(
    new Set([
      'http://localhost:3000',
      'http://localhost:3002',
      'https://member-app-five-pied.vercel.app',
      ...extraOrigins,
    ]),
  );

  app.enableCors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('Retail Member API')
    .setDescription('API documentation for Retail Member Platform')
    .setVersion('1.0')
    .addTag('Members', 'Member management endpoints')
    .addTag('Public CMS', 'Public Retail Website & LINE MINI App content')
    .addTag('Admin - Banners', 'WMS Admin banner management')
    .addTag('Admin - Promotions', 'WMS Admin promotion management')
    .addTag('Admin - Coupons', 'WMS Admin coupon management')
    .addTag('Admin - Mission Displays', 'WMS Admin POS mission display overlays')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'access-token',
    )
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('docs', app, documentFactory, {
    useGlobalPrefix: true,
  });

  await app.listen(3001);
}

bootstrap();
