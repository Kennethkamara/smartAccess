import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { NotificationsService } from '../notifications/notifications.service';
import { FacilityWebSocketGateway } from '../websocket/websocket.gateway';
import { GoogleMeetService } from './google-meet.service';
import { CreateMeetingRoomDto } from './dto/create-meeting-room.dto';
import { CreateMeetingBookingDto } from './dto/create-meeting-booking.dto';
import { CreateOnlineMeetingDto } from './dto/create-online-meeting.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class MeetingsService {
  private readonly logger = new Logger(MeetingsService.name);

  constructor(
    private supabaseService: SupabaseService,
    private blockchainService: BlockchainService,
    private notificationsService: NotificationsService,
    private wsGateway: FacilityWebSocketGateway,
    private googleMeetService: GoogleMeetService,
  ) {}

  private get client() {
    return this.supabaseService.getClient();
  }

  async createRoom(createRoomDto: CreateMeetingRoomDto) {
    const webrtcRoomId = uuidv4();
    const { data, error } = await this.client
      .from('meeting_rooms')
      .insert({ ...createRoomDto, webrtcRoomId })
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async findAllRooms(available?: boolean) {
    let query = this.client.from('meeting_rooms').select('*');
    if (available !== undefined) query = query.eq('isAvailable', available);

    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  async findOneRoom(id: string) {
    const { data, error } = await this.client
      .from('meeting_rooms')
      .select('*, bookings:meeting_bookings(*)')
      .eq('id', id)
      .eq('meeting_bookings.status', 'CONFIRMED')
      .single();

    if (error || !data) throw new NotFoundException('Meeting room not found');
    return data;
  }

  async createBooking(createBookingDto: CreateMeetingBookingDto, userId: string) {
    const { data: room } = await this.client
      .from('meeting_rooms')
      .select('*')
      .eq('id', createBookingDto.roomId)
      .single();

    if (!room) throw new NotFoundException('Meeting room not found');
    if (!room.isAvailable) throw new BadRequestException('Meeting room is not available');

    const { data: conflict } = await this.client
      .from('meeting_bookings')
      .select('id')
      .eq('roomId', createBookingDto.roomId)
      .eq('status', 'CONFIRMED')
      .or(`startTime.lte.${createBookingDto.endTime},endTime.gte.${createBookingDto.startTime}`)
      .limit(1);

    if (conflict && conflict.length > 0) {
      throw new BadRequestException('Meeting room is already booked for this time slot');
    }

    const videoConferenceId = room.videoEnabled ? room.webrtcRoomId : null;

    const { data: booking, error: createError } = await this.client
      .from('meeting_bookings')
      .insert({
        userId,
        roomId: createBookingDto.roomId,
        title: createBookingDto.title,
        description: createBookingDto.description,
        startTime: createBookingDto.startTime,
        endTime: createBookingDto.endTime,
        attendees: createBookingDto.attendees || [],
        status: 'CONFIRMED',
        isOnline: false,
        googleMeetLink: null,
      })
      .select('*, room:meeting_rooms(*), user:users!userId(id, email, firstName, lastName)')
      .single();

    if (createError) throw new BadRequestException(createError.message);

    const txHash = await this.blockchainService.logEvent({
      eventType: 'MEETING_BOOKED',
      entityType: 'MeetingBooking',
      entityId: booking.id,
      details: { userId, roomId: createBookingDto.roomId, startTime: createBookingDto.startTime },
    });

    await this.client
      .from('meeting_bookings')
      .update({ blockchainTxHash: txHash })
      .eq('id', booking.id);

    this.wsGateway.broadcastMeetingEvent('meeting-booked', booking);
    return booking;
  }

  async getUserBookings(userId: string) {
    const { data, error } = await this.client
      .from('meeting_bookings')
      .select('*, room:meeting_rooms(*), user:users!userId(id, email, firstName, lastName)')
      .or(`userId.eq.${userId},attendees.cs.{"${userId}"}`)
      .order('startTime', { ascending: false });

    if (error) throw error;
    return data;
  }

  async cancelBooking(bookingId: string, userId: string) {
    const { data: booking } = await this.client
      .from('meeting_bookings')
      .select('userId')
      .eq('id', bookingId)
      .single();

    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.userId !== userId) throw new BadRequestException('Unauthorized');

    const { data, error } = await this.client
      .from('meeting_bookings')
      .update({ status: 'CANCELLED' })
      .eq('id', bookingId)
      .select()
      .single();

    if (error) throw error;
    this.wsGateway.broadcastMeetingEvent('meeting-cancelled', data);
    return data;
  }

  async updateMinutes(bookingId: string, minutes: string, userId: string) {
    const { data: booking } = await this.client
      .from('meeting_bookings')
      .select('userId')
      .eq('id', bookingId)
      .single();

    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.userId !== userId) throw new BadRequestException('Unauthorized');

    const { data, error } = await this.client
      .from('meeting_bookings')
      .update({ minutes })
      .eq('id', bookingId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async createOnlineMeeting(createOnlineMeetingDto: CreateOnlineMeetingDto, userId: string) {
    let googleMeetLink: string | null = null;
    let videoConferenceId: string | null = uuidv4();

    if (createOnlineMeetingDto.useGoogleMeet) {
      try {
        const meetData = await this.googleMeetService.createMeeting(
          createOnlineMeetingDto.title,
          createOnlineMeetingDto.startTime,
          createOnlineMeetingDto.endTime,
          [],
        );
        googleMeetLink = meetData.meetLink;
      } catch (err) {
        this.logger.error('Google Meet failed, fallback to WebRTC');
      }
    }

    const { data: booking, error } = await this.client
      .from('meeting_bookings')
      .insert({
        userId,
        title: createOnlineMeetingDto.title,
        description: createOnlineMeetingDto.description,
        startTime: createOnlineMeetingDto.startTime,
        endTime: createOnlineMeetingDto.endTime,
        attendees: createOnlineMeetingDto.attendees || [],
        status: 'CONFIRMED',
        isOnline: true,
        googleMeetLink,
      })
      .select('*, user:users!userId(id, email, firstName, lastName)')
      .single();

    if (error) throw new BadRequestException(error.message);

    const txHash = await this.blockchainService.logEvent({
      eventType: 'ONLINE_MEETING_CREATED',
      entityType: 'MeetingBooking',
      entityId: booking.id,
      details: { userId, title: booking.title, isOnline: true },
    });

    await this.client
      .from('meeting_bookings')
      .update({ blockchainTxHash: txHash })
      .eq('id', booking.id);

    this.wsGateway.broadcastMeetingEvent('online-meeting-created', booking);
    return booking;
  }

  async getOnlineMeetings(userId: string) {
    const { data, error } = await this.client
      .from('meeting_bookings')
      .select('*, user:users!userId(id, email, firstName, lastName)')
      .eq('isOnline', true)
      .or(`userId.eq.${userId},attendees.cs.{"${userId}"}`)
      .order('startTime', { ascending: false });

    if (error) return [];
    return data;
  }
}
