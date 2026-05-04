import { Module } from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { VehiclesController } from './vehicles.controller';
import { SupabaseModule } from '../supabase/supabase.module';
import { QrCodeModule } from '../qr-code/qr-code.module';
import { BlockchainModule } from '../blockchain/blockchain.module';
import { WebSocketModule } from '../websocket/websocket.module';

@Module({
  imports: [SupabaseModule, QrCodeModule, BlockchainModule, WebSocketModule],
  controllers: [VehiclesController],
  providers: [VehiclesService],
  exports: [VehiclesService],
})
export class VehiclesModule {}
