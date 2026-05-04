import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { NotificationsService } from '../notifications/notifications.service';
import { FacilityWebSocketGateway } from '../websocket/websocket.gateway';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';

@Injectable()
export class AppointmentsService {
  constructor(
    private supabaseService: SupabaseService,
    private blockchainService: BlockchainService,
    private notificationsService: NotificationsService,
    private wsGateway: FacilityWebSocketGateway,
  ) {}

  private get client() {
    return this.supabaseService.getClient();
  }

  async create(createAppointmentDto: CreateAppointmentDto, citizenId: string) {
    const { data: official } = await this.client
      .from('users')
      .select('id, email')
      .eq('id', createAppointmentDto.officialId)
      .single();

    if (!official) throw new NotFoundException('Official not found');

    const { data: conflict } = await this.client
      .from('appointments')
      .select('id')
      .eq('officialId', createAppointmentDto.officialId)
      .in('status', ['PENDING', 'APPROVED'])
      .eq('appointmentDate', createAppointmentDto.appointmentDate)
      .eq('appointmentTime', createAppointmentDto.appointmentTime)
      .limit(1);

    if (conflict && conflict.length > 0) throw new BadRequestException('Official already has an appointment');

    const { data: appointment, error } = await this.client
      .from('appointments')
      .insert({
        citizenId,
        officialId: createAppointmentDto.officialId,
        ministry: createAppointmentDto.ministry,
        department: createAppointmentDto.department,
        purpose: createAppointmentDto.purpose,
        appointmentDate: createAppointmentDto.appointmentDate,
        appointmentTime: createAppointmentDto.appointmentTime,
        status: 'PENDING',
      })
      .select('*, citizen:users!citizenId(*), official:users!officialId(*)')
      .single();

    if (error) throw new BadRequestException(error.message);

    await this.notificationsService.sendEmail({
      to: official.email,
      subject: 'New Appointment Request',
      text: `New appointment from ${appointment.citizen.firstName} ${appointment.citizen.lastName}`,
    });

    this.wsGateway.broadcastAppointmentEvent('appointment-created', appointment);
    return appointment;
  }

  async findAll(filters?: { citizenId?: string; officialId?: string; status?: string; date?: string }) {
    let query = this.client
      .from('appointments')
      .select('*, citizen:users!citizenId(id, email, firstName, lastName), official:users!officialId(id, email, firstName, lastName)');

    if (filters?.citizenId) query = query.eq('citizenId', filters.citizenId);
    if (filters?.officialId) query = query.eq('officialId', filters.officialId);
    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.date) query = query.eq('appointmentDate', filters.date);

    const { data, error } = await query.order('appointmentDate', { ascending: false });
    if (error) throw error;
    return data;
  }

  async findOne(id: string) {
    const { data, error } = await this.client
      .from('appointments')
      .select('*, citizen:users!citizenId(*), official:users!officialId(*)')
      .eq('id', id)
      .single();

    if (error || !data) throw new NotFoundException('Appointment not found');
    return data;
  }

  async updateStatus(id: string, updateDto: UpdateAppointmentStatusDto, officialId: string) {
    const appointment = await this.findOne(id);
    if (appointment.officialId !== officialId) throw new BadRequestException('Unauthorized');

    const { data: updated, error } = await this.client
      .from('appointments')
      .update({ status: updateDto.status, rejectionReason: updateDto.rejectionReason })
      .eq('id', id)
      .select('*, citizen:users!citizenId(*), official:users!officialId(*)')
      .single();

    if (error) throw error;

    const txHash = await this.blockchainService.logEvent({
      eventType: 'APPOINTMENT_UPDATED',
      entityType: 'Appointment',
      entityId: id,
      details: { status: updateDto.status, officialId },
    });

    await this.client.from('appointments').update({ blockchainTxHash: txHash }).eq('id', id);

    if (updateDto.status === 'APPROVED') {
      await this.notificationsService.sendEmail({
        to: appointment.citizen.email,
        subject: 'Appointment Approved',
        text: `Your appointment with ${appointment.official.firstName} has been approved.`,
      });
    }

    this.wsGateway.broadcastAppointmentEvent('appointment-updated', updated);
    return updated;
  }

  async cancel(id: string, userId: string) {
    const appointment = await this.findOne(id);
    if (appointment.citizenId !== userId && appointment.officialId !== userId) throw new BadRequestException('Unauthorized');

    const { data, error } = await this.client
      .from('appointments')
      .update({ status: 'CANCELLED' })
      .eq('id', id)
      .select('*, citizen:users!citizenId(*), official:users!officialId(*)')
      .single();

    if (error) throw error;
    this.wsGateway.broadcastAppointmentEvent('appointment-cancelled', data);
    return data;
  }
}
