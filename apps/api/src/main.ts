import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(__dirname, '..', '..', '..', '.env') });
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import compression from 'compression';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  const prefix = process.env.API_PREFIX || '/api';
  app.setGlobalPrefix(prefix);

  app.use(helmet());
  app.use(compression());

  const allowedOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
    : ['http://localhost:3000', 'http://localhost:3001'];

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter());

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Pinterest Engine API')
      .setDescription('Pinterest Marketing Automation Platform')
      .setVersion('1.0.0')
      .addBearerAuth()
      .addTag('Health', 'Service health and readiness')
      .addTag('Auth', 'Authentication and registration')
      .addTag('Workspace', 'Workspace management')
      .addTag('Campaign', 'Campaign CRUD and management')
      .addTag('Research', 'Keyword and board research')
      .addTag('Prompts', 'Prompt template management')
      .addTag('Generation', 'Image generation pipeline')
      .addTag('Drive', 'Google Drive integration')
      .addTag('SEO', 'Pin SEO optimization')
      .addTag('Pin Management', 'Pin review and approval')
      .addTag('Publishing', 'Pinterest publishing pipeline')
      .addTag('Extension', 'Chrome extension sync')
      .addTag('Sheets', 'Google Sheets integration')
      .addTag('Analytics', 'Performance analytics')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(`${prefix}/docs`, app, document);
    logger.log(`Swagger docs at http://localhost:${process.env.API_PORT || 4000}${prefix}/docs`);
  }

  const port = parseInt(process.env.API_PORT || '4000', 10);
  await app.listen(port);
  logger.log(`Pinterest Engine API v1.0.0 running on http://localhost:${port}${prefix}`);
  logger.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.log(`CORS origins: ${allowedOrigins.join(', ')}`);
}

bootstrap();
