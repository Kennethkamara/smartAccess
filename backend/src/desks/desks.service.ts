import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { FacilityWebSocketGateway } from '../websocket/websocket.gateway';
import { CreateDeskDto } from './dto/create-desk.dto';
import { CreateDeskBookingDto } from './dto/create-desk-booking.dto';
import { BookingStatus } from '@prisma/client';

@Injectable()
export class DesksService {
  constructor(
    private prisma: PrismaService,
    private blockchainService: BlockchainService,
    private wsGateway: FacilityWebSocketGateway,
  ) {}

  async createDesk(createDeskDto: CreateDeskDto) {
    return this.prisma.desk.create({
      data: createDeskDto,
    });
  }

  async findAllDesks(available?: boolean) {
    const where = available !== undefined ? { isAvailable: available } : {};
    return this.prisma.desk.findMany({
      where,
      include: {
        _count: {
          select: {
            bookings: {
              where: {
                status: 'CONFIRMED',
                bookingDate: {
                  gte: new Date(),
                },
              },
            },
          },
        },
      },
    });
  }

  async findOneDesk(id: string) {
    const desk = await this.prisma.desk.findUnique({
      where: { id },
      include: {
        bookings: {
          where: {
            status: 'CONFIRMED',
            bookingDate: {
              gte: new Date(),
            },
          },
          orderBy: {
            bookingDate: 'asc',
          },
        },
      },
    });

    if (!desk) {
      throw new NotFoundException('Desk not found');
    }

    return desk;
  }

  async createBooking(createBookingDto: CreateDeskBookingDto, userId: string) {
    const desk = await this.prisma.desk.findUnique({
      where: { id: createBookingDto.deskId },
    });

    if (!desk) {
      throw new NotFoundException('Desk not found');
    }

    if (!desk.isAvailable) {
      throw new BadRequestException('Desk is not available');
    }

    // Check for conflicts
    const conflictingBooking = await this.prisma.deskBooking.findFirst({
      where: {
        deskId: createBookingDto.deskId,
        status: 'CONFIRMED',
        bookingDate: createBookingDto.bookingDate,
        OR: [
          {
            startTime: {
              lte: createBookingDto.endTime,
            },
            endTime: {
              gte: createBookingDto.startTime,
            },
          },
        ],
      },
    });

    if (conflictingBooking) {
      throw new BadRequestException('Desk is already booked for this time slot');
    }

    const booking = await this.prisma.deskBooking.create({
      data: {
        userId,
        deskId: createBookingDto.deskId,
        bookingDate: createBookingDto.bookingDate,
        startTime: createBookingDto.startTime,
        endTime: createBookingDto.endTime,
        priority: createBookingDto.priority || 0,
        status: 'CONFIRMED',
      },
      include: {
        desk: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    // Log to blockchain
    const txHash = await this.blockchainService.logEvent({
      eventType: 'DESK_BOOKED',
      entityType: 'DeskBooking',
      entityId: booking.id,
      details: {
        userId,
        deskId: createBookingDto.deskId,
        bookingDate: createBookingDto.bookingDate,
      },
    });

    await this.prisma.deskBooking.update({
      where: { id: booking.id },
      data: { blockchainTxHash: txHash },
    });

    // Broadcast real-time update
    this.wsGateway.broadcastDeskEvent('booking-created', booking);

    return booking;
  }

  async getUserBookings(userId: string) {
    return this.prisma.deskBooking.findMany({
      where: { userId },
      include: {
        desk: true,
      },
      orderBy: {
        bookingDate: 'desc',
      },
    });
  }

  async cancelBooking(bookingId: string, userId: string) {
    const booking = await this.prisma.deskBooking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new BadRequestException('You can only cancel your own bookings');
    }

    const cancelled = await this.prisma.deskBooking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED' },
      include: {
        desk: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    // Broadcast real-time update
    this.wsGateway.broadcastDeskEvent('booking-cancelled', cancelled);

    return cancelled;
  }
}

