import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { NotificationsService } from '../notifications/notifications.service';
import { FacilityWebSocketGateway } from '../websocket/websocket.gateway';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';
import { AppointmentStatus } from '@prisma/client';

@Injectable()
export class AppointmentsService {
  constructor(
    private prisma: PrismaService,
    private blockchainService: BlockchainService,
    private notificationsService: NotificationsService,
    private wsGateway: FacilityWebSocketGateway,
  ) {}

  async create(createAppointmentDto: CreateAppointmentDto, citizenId: string) {
    // Verify official exists
    const official = await this.prisma.user.findUnique({
      where: { id: createAppointmentDto.officialId },
    });

    if (!official) {
      throw new NotFoundException('Official not found');
    }

    // Check for conflicts
    const conflictingAppointment = await this.prisma.appointment.findFirst({
      where: {
        officialId: createAppointmentDto.officialId,
        status: {
          in: [AppointmentStatus.PENDING, AppointmentStatus.APPROVED],
        },
        appointmentDate: createAppointmentDto.appointmentDate,
        appointmentTime: createAppointmentDto.appointmentTime,
      },
    });

    if (conflictingAppointment) {
      throw new BadRequestException('Official already has an appointment at this time');
    }

    const appointment = await this.prisma.appointment.create({
      data: {
        citizenId,
        officialId: createAppointmentDto.officialId,
        ministry: createAppointmentDto.ministry,
        department: createAppointmentDto.department,
        purpose: createAppointmentDto.purpose,
        description: createAppointmentDto.description,
        appointmentDate: createAppointmentDto.appointmentDate,
        appointmentTime: createAppointmentDto.appointmentTime,
        duration: createAppointmentDto.duration || 30,
        status: AppointmentStatus.PENDING,
      },
      include: {
        citizen: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        official: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ministry: true,
            department: true,
          },
        },
      },
    });

    // Send notification to official
    await this.notificationsService.sendEmail({
      to: official.email,
      subject: 'New Appointment Request',
      text: `You have a new appointment request from ${appointment.citizen.firstName} ${appointment.citizen.lastName}`,
    });

    // Broadcast real-time update
    this.wsGateway.broadcastAppointmentEvent('appointment-created', appointment);

    return appointment;
  }

  async findAll(filters?: {
    citizenId?: string;
    officialId?: string;
    status?: AppointmentStatus;
    date?: string;
  }) {
    const where: any = {};

    if (filters?.citizenId) {
      where.citizenId = filters.citizenId;
    }

    if (filters?.officialId) {
      where.officialId = filters.officialId;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.date) {
      where.appointmentDate = {
        gte: new Date(filters.date),
        lt: new Date(new Date(filters.date).setDate(new Date(filters.date).getDate() + 1)),
      };
    }

    return this.prisma.appointment.findMany({
      where,
      include: {
        citizen: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        official: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ministry: true,
            department: true,
          },
        },
      },
      orderBy: {
        appointmentDate: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
      include: {
        citizen: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            nin: true,
            passport: true,
          },
        },
        official: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ministry: true,
            department: true,
            position: true,
          },
        },
      },
    });

    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    return appointment;
  }

  async updateStatus(
    id: string,
    updateDto: UpdateAppointmentStatusDto,
    officialId: string,
  ) {
    const appointment = await this.findOne(id);

    if (appointment.officialId !== officialId) {
      throw new BadRequestException('You can only update your own appointments');
    }

    const updated = await this.prisma.appointment.update({
      where: { id },
      data: {
        status: updateDto.status,
        rejectionReason: updateDto.rejectionReason,
      },
      include: {
        citizen: true,
        official: true,
      },
    });

    // Log to blockchain
    const txHash = await this.blockchainService.logEvent({
      eventType: 'APPOINTMENT_STATUS_UPDATED',
      entityType: 'Appointment',
      entityId: id,
      details: {
        status: updateDto.status,
        officialId,
        timestamp: new Date().toISOString(),
      },
    });

    await this.prisma.appointment.update({
      where: { id },
      data: { blockchainTxHash: txHash },
    });

    // Send notification to citizen
    if (updateDto.status === AppointmentStatus.APPROVED) {
      await this.notificationsService.sendEmail({
        to: appointment.citizen.email,
        subject: 'Appointment Approved',
        text: `Your appointment with ${appointment.official.firstName} ${appointment.official.lastName} on ${appointment.appointmentDate} has been approved.`,
      });

      // Send reminder 24 hours before
      // This would be handled by a scheduled job in production
    } else if (updateDto.status === AppointmentStatus.REJECTED) {
      await this.notificationsService.sendEmail({
        to: appointment.citizen.email,
        subject: 'Appointment Rejected',
        text: `Your appointment request has been rejected. Reason: ${updateDto.rejectionReason || 'No reason provided'}`,
      });
    }

    // Broadcast real-time update
    this.wsGateway.broadcastAppointmentEvent('appointment-updated', updated);

    return updated;
  }

  async cancel(id: string, userId: string) {
    const appointment = await this.findOne(id);

    if (appointment.citizenId !== userId && appointment.officialId !== userId) {
      throw new BadRequestException('You can only cancel your own appointments');
    }

    const cancelled = await this.prisma.appointment.update({
      where: { id },
      data: { status: AppointmentStatus.CANCELLED },
      include: {
        citizen: true,
        official: true,
      },
    });

    // Broadcast real-time update
    this.wsGateway.broadcastAppointmentEvent('appointment-cancelled', cancelled);

    return cancelled;
  }
}

