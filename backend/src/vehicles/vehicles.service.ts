import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { QrCodeService } from '../qr-code/qr-code.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { FacilityWebSocketGateway } from '../websocket/websocket.gateway';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { VerifyVehicleDto } from './dto/verify-vehicle.dto';
import { VehicleStatus } from '@prisma/client';

@Injectable()
export class VehiclesService {
  constructor(
    private prisma: PrismaService,
    private qrCodeService: QrCodeService,
    private blockchainService: BlockchainService,
    private wsGateway: FacilityWebSocketGateway,
  ) {}

  async create(createVehicleDto: CreateVehicleDto) {
    // Generate QR code
    const qrData = {
      licensePlate: createVehicleDto.licensePlate,
      vehicleId: null, // Will be set after creation
      timestamp: new Date().toISOString(),
    };

    const qrCode = await this.qrCodeService.generateQRCode(JSON.stringify(qrData));

    const vehicle = await this.prisma.vehicle.create({
      data: {
        ...createVehicleDto,
        qrCode,
        status: VehicleStatus.PENDING,
      },
    });

    // Update QR code with vehicle ID
    const updatedQrData = {
      ...qrData,
      vehicleId: vehicle.id,
    };
    const updatedQrCode = await this.qrCodeService.generateQRCode(JSON.stringify(updatedQrData));

    await this.prisma.vehicle.update({
      where: { id: vehicle.id },
      data: { qrCode: updatedQrCode },
    });

    return {
      ...vehicle,
      qrCode: updatedQrCode,
    };
  }

  async findAll(filters?: { status?: VehicleStatus; ministry?: string }) {
    const where: any = {};

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.ministry) {
      where.ministry = filters.ministry;
    }

    return this.prisma.vehicle.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
      include: {
        verifications: {
          orderBy: {
            entryTime: 'desc',
          },
          take: 10,
        },
      },
    });

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    return vehicle;
  }

  async findByLicensePlate(licensePlate: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { licensePlate },
    });

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    return vehicle;
  }

  async updateStatus(id: string, status: VehicleStatus) {
    return this.prisma.vehicle.update({
      where: { id },
      data: { status },
    });
  }

  async verifyEntry(verifyDto: VerifyVehicleDto, securityPersonnelId: string) {
    let vehicle;

    if (verifyDto.licensePlate) {
      vehicle = await this.findByLicensePlate(verifyDto.licensePlate);
    } else if (verifyDto.qrCode) {
      try {
        const qrData = JSON.parse(await this.qrCodeService.verifyQRCode(verifyDto.qrCode));
        vehicle = await this.prisma.vehicle.findUnique({
          where: { id: qrData.vehicleId },
        });

        if (!vehicle) {
          throw new NotFoundException('Vehicle not found');
        }
      } catch (error) {
        throw new BadRequestException('Invalid QR code');
      }
    } else {
      throw new BadRequestException('Either license plate or QR code must be provided');
    }

    if (vehicle.status !== VehicleStatus.APPROVED) {
      throw new BadRequestException(`Vehicle status is ${vehicle.status}. Only approved vehicles can enter.`);
    }

    // Check if vehicle has expired registration
    if (vehicle.expiryDate && new Date() > vehicle.expiryDate) {
      throw new BadRequestException('Vehicle registration has expired');
    }

    // Create verification record
    const verification = await this.prisma.vehicleVerification.create({
      data: {
        vehicleId: vehicle.id,
        verifiedBy: securityPersonnelId,
        entryTime: new Date(),
        purpose: verifyDto.purpose,
        notes: verifyDto.notes,
      },
      include: {
        vehicle: true,
      },
    });

    // Update last verified timestamp
    await this.prisma.vehicle.update({
      where: { id: vehicle.id },
      data: { lastVerifiedAt: new Date() },
    });

    // Log to blockchain
    const txHash = await this.blockchainService.logEvent({
      eventType: 'VEHICLE_ENTRY',
      entityType: 'VehicleVerification',
      entityId: verification.id,
      details: {
        vehicleId: vehicle.id,
        licensePlate: vehicle.licensePlate,
        verifiedBy: securityPersonnelId,
        timestamp: new Date().toISOString(),
      },
    });

    await this.prisma.vehicleVerification.update({
      where: { id: verification.id },
      data: { blockchainTxHash: txHash },
    });

    // Create audit log
    await this.prisma.auditLog.create({
      data: {
        userId: securityPersonnelId,
        action: 'VEHICLE_ENTRY',
        entityType: 'Vehicle',
        entityId: vehicle.id,
        details: {
          licensePlate: vehicle.licensePlate,
          timestamp: new Date().toISOString(),
        },
        blockchainTxHash: txHash,
      },
    });

    // Broadcast via WebSocket
    this.wsGateway.broadcastVehicleEvent('vehicle-entry', verification);

    return verification;
  }

  async verifyExit(verificationId: string, securityPersonnelId: string) {
    const verification = await this.prisma.vehicleVerification.findUnique({
      where: { id: verificationId },
    });

    if (!verification) {
      throw new NotFoundException('Verification record not found');
    }

    if (verification.exitTime) {
      throw new BadRequestException('Vehicle has already exited');
    }

    const updated = await this.prisma.vehicleVerification.update({
      where: { id: verificationId },
      data: {
        exitTime: new Date(),
      },
      include: {
        vehicle: true,
      },
    });

    // Log to blockchain
    const txHash = await this.blockchainService.logEvent({
      eventType: 'VEHICLE_EXIT',
      entityType: 'VehicleVerification',
      entityId: verificationId,
      details: {
        vehicleId: verification.vehicleId,
        timestamp: new Date().toISOString(),
      },
    });

    await this.prisma.vehicleVerification.update({
      where: { id: verificationId },
      data: { blockchainTxHash: txHash },
    });

    // Broadcast via WebSocket
    this.wsGateway.broadcastVehicleEvent('vehicle-exit', updated);

    return updated;
  }
}

