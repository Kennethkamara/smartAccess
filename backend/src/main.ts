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

  // Configure CORS based on environment
  if (nodeEnv === 'development') {
    // Development: Allow localhost, loopback, and local network IPs
    const allowedOrigins = corsOrigin 
      ? corsOrigin.split(',').map(origin => origin.trim())
      : [
          'http://localhost:3000',
          'http://localhost:3001',
          'http://127.0.0.1:3000',
          'http://127.0.0.1:3001',
        ];
    
    logger.log(`CORS Configuration (Development): Allowed origins: ${allowedOrigins.join(', ')}`);
    
    app.enableCors({
      origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, etc.)
        if (!origin) return callback(null, true);
        
        // Check if origin is in explicitly allowed list
        if (allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        
        // Allow localhost, loopback, and local network IPs with any port
        const localhostPattern = /^http:\/\/localhost:\d+$/;
        const loopbackPattern = /^http:\/\/127\.0\.0\.1:\d+$/;
        const localNetworkPattern = /^http:\/\/(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2[0-9]|3[01])\.\d+\.\d+):\d+$/;
        
        if (localhostPattern.test(origin) || 
            loopbackPattern.test(origin) || 
            localNetworkPattern.test(origin)) {
          return callback(null, true);
        }
        
        logger.warn(`CORS blocked origin: ${origin}`);
        callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    });
  } else {
    // Production: Use strict CORS with configured origins only
    app.enableCors({
      origin: corsOrigin 
        ? corsOrigin.split(',').map(origin => origin.trim())
        : ['http://localhost:3000'],
      credentials: true,
    });
  }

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

