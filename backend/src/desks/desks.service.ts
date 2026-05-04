import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { FacilityWebSocketGateway } from '../websocket/websocket.gateway';
import { CreateDeskDto } from './dto/create-desk.dto';
import { CreateDeskBookingDto } from './dto/create-desk-booking.dto';

@Injectable()
export class DesksService {
  constructor(
    private supabaseService: SupabaseService,
    private blockchainService: BlockchainService,
    private wsGateway: FacilityWebSocketGateway,
  ) {}

  private get client() {
    return this.supabaseService.getClient();
  }

  async createDesk(createDeskDto: CreateDeskDto) {
    const { data, error } = await this.client
      .from('desks')
      .insert(createDeskDto)
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async findAllDesks(available?: boolean) {
    let query = this.client.from('desks').select('*');
    if (available !== undefined) query = query.eq('isAvailable', available);

    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  async findOneDesk(id: string) {
    const { data, error } = await this.client
      .from('desks')
      .select('*, bookings:desk_bookings(*)')
      .eq('id', id)
      .eq('desk_bookings.status', 'CONFIRMED')
      .single();

    if (error || !data) throw new NotFoundException('Desk not found');
    return data;
  }

  async createBooking(createBookingDto: CreateDeskBookingDto, userId: string) {
    const { data: desk } = await this.client
      .from('desks')
      .select('*')
      .eq('id', createBookingDto.deskId)
      .single();

    if (!desk) throw new NotFoundException('Desk not found');
    if (!desk.isAvailable) throw new BadRequestException('Desk is not available');

    const { data: conflict } = await this.client
      .from('desk_bookings')
      .select('id')
      .eq('deskId', createBookingDto.deskId)
      .eq('status', 'CONFIRMED')
      .eq('bookingDate', createBookingDto.bookingDate)
      .or(`startTime.lte.${createBookingDto.endTime},endTime.gte.${createBookingDto.startTime}`)
      .limit(1);

    if (conflict && conflict.length > 0) {
      throw new BadRequestException('Desk is already booked for this time slot');
    }

    const { data: booking, error: createError } = await this.client
      .from('desk_bookings')
      .insert({
        userId,
        deskId: createBookingDto.deskId,
        bookingDate: createBookingDto.bookingDate,
        startTime: createBookingDto.startTime,
        endTime: createBookingDto.endTime,
        status: 'CONFIRMED',
      })
      .select('*, desk:desks(*), user:users!userId(id, email, firstName, lastName)')
      .single();

    if (createError) throw new BadRequestException(createError.message);

    const txHash = await this.blockchainService.logEvent({
      eventType: 'DESK_BOOKED',
      entityType: 'DeskBooking',
      entityId: booking.id,
      details: { userId, deskId: createBookingDto.deskId, bookingDate: createBookingDto.bookingDate },
    });

    await this.client
      .from('desk_bookings')
      .update({ blockchainTxHash: txHash })
      .eq('id', booking.id);

    this.wsGateway.broadcastDeskEvent('booking-created', booking);
    return booking;
  }

  async getUserBookings(userId: string) {
    const { data, error } = await this.client
      .from('desk_bookings')
      .select('*, desk:desks(*)')
      .eq('userId', userId)
      .order('bookingDate', { ascending: false });

    if (error) throw error;
    return data;
  }

  async cancelBooking(bookingId: string, userId: string) {
    const { data: booking } = await this.client
      .from('desk_bookings')
      .select('userId')
      .eq('id', bookingId)
      .single();

    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.userId !== userId) throw new BadRequestException('Unauthorized');

    const { data, error } = await this.client
      .from('desk_bookings')
      .update({ status: 'CANCELLED' })
      .eq('id', bookingId)
      .select('*, desk:desks(*), user:users!userId(id, email, firstName, lastName)')
      .single();

    if (error) throw error;
    this.wsGateway.broadcastDeskEvent('booking-cancelled', data);
    return data;
  }
}
