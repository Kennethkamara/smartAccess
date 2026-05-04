import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { VisitorsModule } from './visitors/visitors.module';
import { DesksModule } from './desks/desks.module';
import { MeetingsModule } from './meetings/meetings.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { AdminModule } from './admin/admin.module';
import { BlockchainModule } from './blockchain/blockchain.module';
import { NotificationsModule } from './notifications/notifications.module';
import { WebSocketModule } from './websocket/websocket.module';
import { SupabaseModule } from './supabase/supabase.module';


/**
 * Resolve root .env file path.
 * When running from backend directory, navigate up one level to project root.
 */
const rootEnvPath = join(process.cwd(), '.env');

/**
 * Root application module.
 * Configures all feature modules, global services, and application-level guards.
 */
@Module({
  imports: [
    // Global configuration module - loads environment variables from root .env file
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: rootEnvPath,
    }),
    // Rate limiting configuration - prevents API abuse
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // Time window: 1 minute
        limit: 100, // Maximum 100 requests per minute per IP
      },
    ]),
    // Feature modules
    AuthModule,
    UsersModule,
    VisitorsModule,
    DesksModule,
    MeetingsModule,
    VehiclesModule,
    AppointmentsModule,
    AdminModule,
    BlockchainModule,
    NotificationsModule,
    WebSocketModule,
    SupabaseModule,
  ],

  controllers: [AppController],
  providers: [
    AppService,
    // Global rate limiting guard - applies to all routes
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}

