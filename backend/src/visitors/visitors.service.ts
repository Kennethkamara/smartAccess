import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { QrCodeService } from '../qr-code/qr-code.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { NotificationsService } from '../notifications/notifications.service';
import { FacilityWebSocketGateway } from '../websocket/websocket.gateway';
import { CreateVisitorDto } from './dto/create-visitor.dto';
import { UpdateVisitorStatusDto } from './dto/update-visitor-status.dto';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class VisitorsService {
  constructor(
    private supabaseService: SupabaseService,
    private qrCodeService: QrCodeService,
    private blockchainService: BlockchainService,
    private notificationsService: NotificationsService,
    private wsGateway: FacilityWebSocketGateway,
  ) {}

  private get client() {
    return this.supabaseService.getClient();
  }

  async create(createVisitorDto: CreateVisitorDto, userId: string) {
    // 1. Handle Visitor User Account
    let { data: visitor } = await this.client
      .from('users')
      .select('id, email')
      .eq('email', createVisitorDto.email)
      .single();

    if (!visitor) {
      const tempPassword = await bcrypt.hash('TempVisitor123!', 10);
      const { data: newUser, error: createError } = await this.client
        .from('users')
        .insert({
          email: createVisitorDto.email,
          password: tempPassword,
          firstName: createVisitorDto.firstName,
          lastName: createVisitorDto.lastName,
          phone: createVisitorDto.phone,
          nin: createVisitorDto.nin,
          passport: createVisitorDto.passport,
          role: 'VISITOR',
        })
        .select()
        .single();
      
      if (createError) throw new BadRequestException(createError.message);
      visitor = newUser;
    }

    // 2. Initial Registration Record
    const { data: registration, error: regError } = await this.client
      .from('visitor_registrations')
      .insert({
        visitorId: visitor.id,
        purpose: createVisitorDto.purpose,
        hostName: createVisitorDto.hostName,
        hostEmail: createVisitorDto.hostEmail,
        hostPhone: createVisitorDto.hostPhone,
        ministry: createVisitorDto.ministry,
        department: createVisitorDto.department,
        expectedDate: createVisitorDto.expectedDate,
        expectedTime: createVisitorDto.expectedTime,
        status: 'PENDING',
      })
      .select(`
        *,
        visitor:users!visitorId (id, email, firstName, lastName, phone)
      `)
      .single();

    if (regError) throw new BadRequestException(regError.message);

    // 3. Generate and Update QR Code
    const qrData = {
      visitorId: visitor.id,
      registrationId: registration.id,
      timestamp: new Date().toISOString(),
    };
    const qrCode = await this.qrCodeService.generateQRCode(JSON.stringify(qrData));
    
    const { data: updatedReg } = await this.client
      .from('visitor_registrations')
      .update({ qrCode })
      .eq('id', registration.id)
      .select()
      .single();

    // 4. Notifications
    await this.notificationsService.sendEmail({
      to: createVisitorDto.hostEmail,
      subject: 'New Visitor Registration Request',
      text: `You have a new visitor request from ${createVisitorDto.firstName} ${createVisitorDto.lastName}`,
    });

    this.wsGateway.broadcastVisitorEvent('visitor-created', updatedReg);

    return updatedReg;
  }

  async findAll(filters?: { status?: string; date?: string }) {
    let query = this.client
      .from('visitor_registrations')
      .select('*, visitor:users!visitorId (id, email, firstName, lastName, phone)');

    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.date) query = query.eq('expectedDate', filters.date);

    const { data, error } = await query.order('createdAt', { ascending: false });
    if (error) throw error;
    return data;
  }

  async findMyRegistrations(userId: string) {
    const { data, error } = await this.client
      .from('visitor_registrations')
      .select('*, visitor:users!visitorId (id, email, firstName, lastName, phone)')
      .eq('visitorId', userId)
      .order('createdAt', { ascending: false });

    if (error) throw error;
    return data;
  }

  async findOne(id: string) {
    const { data, error } = await this.client
      .from('visitor_registrations')
      .select('*, visitor:users!visitorId (id, email, firstName, lastName, phone, nin, passport)')
      .eq('id', id)
      .single();

    if (error || !data) throw new NotFoundException('Visitor registration not found');
    return data;
  }

  async updateStatus(id: string, updateDto: UpdateVisitorStatusDto, securityPersonnelId: string) {
    const registration = await this.findOne(id);

    const updateData: any = { status: updateDto.status };
    if (updateDto.rejectionReason) updateData.rejectionReason = updateDto.rejectionReason;
    
    if (updateDto.status === 'CHECKED_IN') {
      updateData.checkedInAt = new Date();
      updateData.checkedInBy = securityPersonnelId;
    } else if (updateDto.status === 'CHECKED_OUT') {
      updateData.checkedOutAt = new Date();
    }

    const { data: updated, error } = await this.client
      .from('visitor_registrations')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);

    // Blockchain logging for security events
    if (['CHECKED_IN', 'CHECKED_OUT'].includes(updateDto.status)) {
      const txHash = await this.blockchainService.logEvent({
        eventType: `VISITOR_${updateDto.status}`,
        entityType: 'VisitorRegistration',
        entityId: id,
        details: { visitorId: registration.visitorId, timestamp: new Date().toISOString() },
      });
      
      await this.client
        .from('visitor_registrations')
        .update({ blockchainTxHash: txHash })
        .eq('id', id);

      // Audit Log
      await this.client.from('audit_logs').insert({
        userId: securityPersonnelId,
        action: `VISITOR_${updateDto.status}`,
        entityType: 'VisitorRegistration',
        entityId: id,
        blockchainTxHash: txHash,
        details: { visitorId: registration.visitorId }
      });
    }

    this.wsGateway.broadcastVisitorEvent('visitor-status-updated', updated);
    return updated;
  }

  async verifyQrCode(qrCode: string) {
    const { data: registration, error } = await this.client
      .from('visitor_registrations')
      .select('*, visitor:users!visitorId (*)')
      .eq('qrCode', qrCode)
      .single();

    if (error || !registration) throw new BadRequestException('Invalid QR code');
    if (registration.status !== 'APPROVED') throw new BadRequestException(`Status is ${registration.status}`);

    return registration;
  }
}
