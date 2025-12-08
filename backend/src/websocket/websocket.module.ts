import { Module } from '@nestjs/common';
import { FacilityWebSocketGateway } from './websocket.gateway';

@Module({
  providers: [FacilityWebSocketGateway],
  exports: [FacilityWebSocketGateway],
})
export class WebSocketModule {}

