import { Module } from '@nestjs/common';
import { DesksService } from './desks.service';
import { DesksController } from './desks.controller';
import { SupabaseModule } from '../supabase/supabase.module';
import { BlockchainModule } from '../blockchain/blockchain.module';
import { WebSocketModule } from '../websocket/websocket.module';

@Module({
  imports: [SupabaseModule, BlockchainModule, WebSocketModule],
  controllers: [DesksController],
  providers: [DesksService],
  exports: [DesksService],
})
export class DesksModule {}
