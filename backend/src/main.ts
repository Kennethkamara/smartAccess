import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

/**
 * Bootstrap function to initialize and start the NestJS application.
 * Configures CORS, validation, exception handling, and Swagger documentation.
 */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  const configService = app.get(ConfigService);
  const port = configService.get('PORT') || 3001;
  const apiPrefix = configService.get('API_PREFIX') || 'api/v1';
  const nodeEnv = configService.get('NODE_ENV') || 'development';
  const corsOrigin = configService.get('CORS_ORIGIN');

  // Set global API prefix for all routes
  app.setGlobalPrefix(apiPrefix);

  // Configure CORS
  app.enableCors({
    origin: true, // Reflect request origin (Permissive for dev)
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Register global exception filter for consistent error handling
  app.useGlobalFilters(new AllExceptionsFilter());

  // Configure global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip properties that don't have decorators
      forbidNonWhitelisted: true, // Throw error if non-whitelisted properties are present
      transform: true, // Automatically transform payloads to DTO instances
    }),
  );

  // Configure Swagger API documentation
  const config = new DocumentBuilder()
    .setTitle('TheTenacity Smart Facility Access & Scheduling API')
    .setDescription('Complete API documentation for TheTenacity facility management system')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('auth', 'Authentication endpoints')
    .addTag('visitors', 'Visitor management')
    .addTag('desks', 'Desk booking')
    .addTag('meetings', 'Meeting room booking')
    .addTag('vehicles', 'Vehicle verification')
    .addTag('appointments', 'Appointment scheduling')
    .addTag('admin', 'Administrative operations')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(port);
  logger.log(`Application is running on: http://localhost:${port}/${apiPrefix}`);
  logger.log(`Swagger documentation: http://localhost:${port}/api/docs`);
}

bootstrap();

