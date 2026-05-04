import { Module } from '@nestjs/common';
import { MeetingsService } from './meetings.service';
import { MeetingsController } from './meetings.controller';
import { GoogleMeetService } from './google-meet.service';
import { SupabaseModule } from '../supabase/supabase.module';
import { BlockchainModule } from '../blockchain/blockchain.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { WebSocketModule } from '../websocket/websocket.module';

@Module({
  imports: [SupabaseModule, BlockchainModule, NotificationsModule, WebSocketModule],
  controllers: [MeetingsController],
  providers: [MeetingsService, GoogleMeetService],
  exports: [MeetingsService, GoogleMeetService],
})
export class MeetingsModule {}
