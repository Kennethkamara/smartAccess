import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { QrCodeService } from '../qr-code/qr-code.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { NotificationsService } from '../notifications/notifications.service';
import { FacilityWebSocketGateway } from '../websocket/websocket.gateway';
import { CreateVisitorDto } from './dto/create-visitor.dto';
import { UpdateVisitorStatusDto } from './dto/update-visitor-status.dto';
import { VisitorStatus } from '@prisma/client';
import * as QRCode from 'qrcode';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class VisitorsService {
  constructor(
    private prisma: PrismaService,
    private qrCodeService: QrCodeService,
    private blockchainService: BlockchainService,
    private notificationsService: NotificationsService,
    private wsGateway: FacilityWebSocketGateway,
  ) {}

  /**
   * Create a new visitor registration.
   * Creates a visitor user account if it doesn't exist, generates QR code,
   * and sends notification to the host.
   * 
   * @param createVisitorDto - Visitor registration data
   * @param userId - ID of the user creating the registration
   * @returns Created visitor registration with QR code
   */
  async create(createVisitorDto: CreateVisitorDto, userId: string) {
    // Check if visitor user account already exists
    let visitor = await this.prisma.user.findUnique({
      where: { email: createVisitorDto.email },
    });

    if (!visitor) {
      // Create new visitor user account with temporary password
      // Visitor will need to set their password on first login
      const tempPassword = await bcrypt.hash('TempVisitor123!', 10);
      
      visitor = await this.prisma.user.create({
        data: {
          email: createVisitorDto.email,
          password: tempPassword,
          firstName: createVisitorDto.firstName,
          lastName: createVisitorDto.lastName,
          phone: createVisitorDto.phone,
          nin: createVisitorDto.nin,
          passport: createVisitorDto.passport,
          role: 'VISITOR',
        },
      });
    }

    // Generate initial QR code (will be updated with registration ID)
    const qrData = {
      visitorId: visitor.id,
      registrationId: null, // Will be set after registration is created
      timestamp: new Date().toISOString(),
    };

    const qrCode = await this.qrCodeService.generateQRCode(JSON.stringify(qrData));
    const qrCodeExpiry = new Date();
    qrCodeExpiry.setDate(qrCodeExpiry.getDate() + 1); // QR code valid for 1 day

    // Create visitor registration record
    const registration = await this.prisma.visitorRegistration.create({
      data: {
        visitorId: visitor.id,
        purpose: createVisitorDto.purpose,
        hostName: createVisitorDto.hostName,
        hostEmail: createVisitorDto.hostEmail,
        hostPhone: createVisitorDto.hostPhone,
        ministry: createVisitorDto.ministry,
        department: createVisitorDto.department,
        expectedDate: new Date(createVisitorDto.expectedDate),
        expectedTime: createVisitorDto.expectedTime,
        status: VisitorStatus.PENDING,
        qrCode,
        qrCodeExpiry,
        idDocumentUrl: createVisitorDto.idDocumentUrl,
      },
      include: {
        visitor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
    });

    // Update QR code with the actual registration ID
    const updatedQrData = {
      ...qrData,
      registrationId: registration.id,
    };
    const updatedQrCode = await this.qrCodeService.generateQRCode(JSON.stringify(updatedQrData));

    // Save the updated QR code to the registration
    await this.prisma.visitorRegistration.update({
      where: { id: registration.id },
      data: { qrCode: updatedQrCode },
    });

    // Send email notification to the host about the new visitor request
    await this.notificationsService.sendEmail({
      to: createVisitorDto.hostEmail,
      subject: 'New Visitor Registration Request',
      text: `You have a new visitor registration request from ${createVisitorDto.firstName} ${createVisitorDto.lastName}`,
    });

    const result = {
      ...registration,
      qrCode: updatedQrCode,
    };

    // Broadcast real-time update via WebSocket
    this.wsGateway.broadcastVisitorEvent('visitor-created', result);

    return result;
  }

  /**
   * Retrieve all visitor registrations with optional filtering.
   * 
   * @param filters - Optional filters for status and date
   * @returns Array of visitor registrations
   */
  async findAll(filters?: { status?: VisitorStatus; date?: string }) {
    const where: any = {};

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.date) {
      where.expectedDate = {
        gte: new Date(filters.date),
        lt: new Date(new Date(filters.date).setDate(new Date(filters.date).getDate() + 1)),
      };
    }

    return this.prisma.visitorRegistration.findMany({
      where,
      include: {
        visitor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * Get all visitor registrations for the authenticated user.
   * 
   * @param userId - ID of the authenticated user
   * @returns Array of visitor registrations for the user
   */
  async findMyRegistrations(userId: string) {
    // Verify user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return [];
    }

    // Return all visitor registrations for this user
    return this.prisma.visitorRegistration.findMany({
      where: {
        visitorId: userId,
      },
      include: {
        visitor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const registration = await this.prisma.visitorRegistration.findUnique({
      where: { id },
      include: {
        visitor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            nin: true,
            passport: true,
          },
        },
      },
    });

    if (!registration) {
      throw new NotFoundException('Visitor registration not found');
    }

    return registration;
  }

  /**
   * Update visitor registration status (approve, reject, check-in, check-out).
   * Handles blockchain logging and real-time notifications.
   * 
   * @param id - Visitor registration ID
   * @param updateDto - Status update data
   * @param securityPersonnelId - ID of security personnel performing the action
   * @returns Updated visitor registration
   */
  async updateStatus(id: string, updateDto: UpdateVisitorStatusDto, securityPersonnelId: string) {
    const registration = await this.findOne(id);

    // Handle check-in status
    if (updateDto.status === VisitorStatus.CHECKED_IN) {
      if (registration.status !== VisitorStatus.APPROVED) {
        throw new BadRequestException('Visitor must be approved before check-in');
      }

      // Verify QR code if provided
      if (updateDto.qrCode && updateDto.qrCode !== registration.qrCode) {
        throw new BadRequestException('Invalid QR code');
      }

      // Validate QR code hasn't expired
      if (registration.qrCodeExpiry && new Date() > registration.qrCodeExpiry) {
        throw new BadRequestException('QR code has expired');
      }

      const updated = await this.prisma.visitorRegistration.update({
        where: { id },
        data: {
          status: VisitorStatus.CHECKED_IN,
          checkedInAt: new Date(),
          checkedInBy: securityPersonnelId,
        },
      });

      // Log check-in event to blockchain for audit trail
      const txHash = await this.blockchainService.logEvent({
        eventType: 'VISITOR_CHECK_IN',
        entityType: 'VisitorRegistration',
        entityId: id,
        details: {
          visitorId: registration.visitorId,
          checkedInBy: securityPersonnelId,
          timestamp: new Date().toISOString(),
        },
      });

      // Store blockchain transaction hash
      await this.prisma.visitorRegistration.update({
        where: { id },
        data: { blockchainTxHash: txHash },
      });

      // Create audit log entry in database
      await this.prisma.auditLog.create({
        data: {
          userId: securityPersonnelId,
          action: 'VISITOR_CHECK_IN',
          entityType: 'VisitorRegistration',
          entityId: id,
          details: {
            visitorId: registration.visitorId,
            timestamp: new Date().toISOString(),
          },
          blockchainTxHash: txHash,
        },
      });

      // Broadcast real-time update via WebSocket
      this.wsGateway.broadcastVisitorEvent('visitor-checked-in', updated);

      return updated;
    }

    // Handle check-out status
    if (updateDto.status === VisitorStatus.CHECKED_OUT) {
      if (registration.status !== VisitorStatus.CHECKED_IN) {
        throw new BadRequestException('Visitor must be checked in before check-out');
      }

      const updated = await this.prisma.visitorRegistration.update({
        where: { id },
        data: {
          status: VisitorStatus.CHECKED_OUT,
          checkedOutAt: new Date(),
        },
      });

      // Log check-out event to blockchain
      const txHash = await this.blockchainService.logEvent({
        eventType: 'VISITOR_CHECK_OUT',
        entityType: 'VisitorRegistration',
        entityId: id,
        details: {
          visitorId: registration.visitorId,
          timestamp: new Date().toISOString(),
        },
      });

      // Store blockchain transaction hash
      await this.prisma.visitorRegistration.update({
        where: { id },
        data: { blockchainTxHash: txHash },
      });

      // Broadcast real-time update via WebSocket
      this.wsGateway.broadcastVisitorEvent('visitor-checked-out', updated);

      return updated;
    }

    // Handle APPROVED or REJECTED status updates
    const updated = await this.prisma.visitorRegistration.update({
      where: { id },
      data: {
        status: updateDto.status,
        rejectionReason: updateDto.rejectionReason,
      },
      include: {
        visitor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
    });

    // Send email notification to visitor if approved
    if (updateDto.status === VisitorStatus.APPROVED) {
      await this.notificationsService.sendEmail({
        to: registration.visitor.email,
        subject: 'Visitor Registration Approved',
        text: `Your visitor registration for ${registration.expectedDate} has been approved.`,
      });
    }

    // Broadcast real-time update via WebSocket
    this.wsGateway.broadcastVisitorEvent('visitor-status-updated', updated);

    return updated;
  }

  /**
   * Verify a QR code and return the associated visitor registration.
   * Validates QR code format, expiry, and visitor status.
   * 
   * @param qrCode - QR code string to verify
   * @returns Visitor registration if valid
   * @throws BadRequestException if QR code is invalid or expired
   */
  async verifyQrCode(qrCode: string) {
    try {
      const qrData = JSON.parse(await this.qrCodeService.verifyQRCode(qrCode));
      const registration = await this.prisma.visitorRegistration.findUnique({
        where: { id: qrData.registrationId },
        include: {
          visitor: true,
        },
      });

      if (!registration) {
        throw new NotFoundException('Invalid QR code');
      }

      if (registration.qrCodeExpiry && new Date() > registration.qrCodeExpiry) {
        throw new BadRequestException('QR code has expired');
      }

      if (registration.status !== VisitorStatus.APPROVED) {
        throw new BadRequestException(`Visitor status is ${registration.status}`);
      }

      return registration;
    } catch (error) {
      throw new BadRequestException('Invalid QR code');
    }
  }
}

