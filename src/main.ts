import {
  type INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { TransformInterceptor } from './common/interceptors/transform.interceptor.js';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { PrismaClientExceptionFilter } from './common/filters/prisma-exception.filter.js';
import { validationExceptionFactory } from './common/pipes/validation-exception.factory.js';
import { setupSwagger } from './config/swagger.config.js';

// --- Vercel deploy: exported so src/serverless.ts can reuse it (same setup as local) ---
export function configureApp(app: INestApplication) {
  const configService = app.get(ConfigService);
  const corsOrigins = configService
    .get<string>('CORS_ORIGIN', 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim());

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });
  app.setGlobalPrefix('api', {
    exclude: ['/'],
  });
  app.enableVersioning({
    type: VersioningType.URI,
  });
  app.useGlobalInterceptors(new TransformInterceptor());
  app.useGlobalFilters(
    new HttpExceptionFilter(),
    new PrismaClientExceptionFilter(),
  );
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  );

  setupSwagger(app);
}
// --- end Vercel deploy ---

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Supaya rate limit per-IP mengenali klien asli di belakang proxy.
  app.set('trust proxy', 1);
  configureApp(app);
  await app.listen(app.get(ConfigService).get<number>('PORT', 3000));
}

// --- Vercel deploy: serverless.ts imports this file, so don't listen() there ---
if (!process.env.VERCEL) {
  await bootstrap();
}
// --- end Vercel deploy ---
