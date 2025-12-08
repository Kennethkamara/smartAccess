import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: '/ws',
})
export class FacilityWebSocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private logger: Logger = new Logger('FacilityWebSocketGateway');

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join-room')
  handleJoinRoom(client: Socket, roomId: string) {
    client.join(roomId);
    this.logger.log(`Client ${client.id} joined room ${roomId}`);
    client.emit('joined-room', roomId);
  }

  @SubscribeMessage('leave-room')
  handleLeaveRoom(client: Socket, roomId: string) {
    client.leave(roomId);
    this.logger.log(`Client ${client.id} left room ${roomId}`);
    client.emit('left-room', roomId);
  }

  // Broadcast visitor check-in/out events
  broadcastVisitorEvent(event: string, data: any) {
    this.server.emit('visitor-event', { event, data });
  }

  // Broadcast meeting room updates
  broadcastMeetingEvent(event: string, data: any) {
    this.server.emit('meeting-event', { event, data });
  }

  // Broadcast vehicle verification events
  broadcastVehicleEvent(event: string, data: any) {
    this.server.emit('vehicle-event', { event, data });
  }

  // Broadcast desk booking updates
  broadcastDeskEvent(event: string, data: any) {
    this.server.emit('desk-event', { event, data });
  }

  // Broadcast appointment updates
  broadcastAppointmentEvent(event: string, data: any) {
    this.server.emit('appointment-event', { event, data });
  }
}

