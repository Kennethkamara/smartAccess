import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { QrCodeService } from '../qr-code/qr-code.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { FacilityWebSocketGateway } from '../websocket/websocket.gateway';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { VerifyVehicleDto } from './dto/verify-vehicle.dto';

@Injectable()
export class VehiclesService {
  constructor(
    private supabaseService: SupabaseService,
    private qrCodeService: QrCodeService,
    private blockchainService: BlockchainService,
    private wsGateway: FacilityWebSocketGateway,
  ) {}

  private get client() {
    return this.supabaseService.getClient();
  }

  async create(createVehicleDto: CreateVehicleDto) {
    const qrData = {
      licensePlate: createVehicleDto.licensePlate,
      vehicleId: null,
      timestamp: new Date().toISOString(),
    };

    const qrCode = await this.qrCodeService.generateQRCode(JSON.stringify(qrData));

    const { data: vehicle, error } = await this.client
      .from('vehicles')
      .insert({
        ...createVehicleDto,
        qrCode,
        status: 'PENDING',
      })
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);

    const updatedQrData = { ...qrData, vehicleId: vehicle.id };
    const updatedQrCode = await this.qrCodeService.generateQRCode(JSON.stringify(updatedQrData));

    const { data: finalVehicle } = await this.client
      .from('vehicles')
      .update({ qrCode: updatedQrCode })
      .eq('id', vehicle.id)
      .select()
      .single();

    return finalVehicle;
  }

  async findAll(filters?: { status?: string; ministry?: string }) {
    let query = this.client.from('vehicles').select('*');

    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.ministry) query = query.eq('ministry', filters.ministry);

    const { data, error } = await query.order('createdAt', { ascending: false });
    if (error) throw error;
    return data;
  }

  async findOne(id: string) {
    const { data: vehicle, error } = await this.client
      .from('vehicles')
      .select('*, verifications:vehicle_verifications(*)')
      .eq('id', id)
      .single();

    if (error || !vehicle) throw new NotFoundException('Vehicle not found');
    return vehicle;
  }

  async findByLicensePlate(licensePlate: string) {
    const { data: vehicle, error } = await this.client
      .from('vehicles')
      .select('*')
      .eq('licensePlate', licensePlate)
      .single();

    if (error || !vehicle) throw new NotFoundException('Vehicle not found');
    return vehicle;
  }

  async updateStatus(id: string, status: string) {
    const { data, error } = await this.client
      .from('vehicles')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async verifyEntry(verifyDto: VerifyVehicleDto, securityPersonnelId: string) {
    let vehicle;

    if (verifyDto.licensePlate) {
      vehicle = await this.findByLicensePlate(verifyDto.licensePlate);
    } else if (verifyDto.qrCode) {
      const qrData = JSON.parse(await this.qrCodeService.verifyQRCode(verifyDto.qrCode));
      vehicle = await this.findOne(qrData.vehicleId);
    } else {
      throw new BadRequestException('Either license plate or QR code must be provided');
    }

    if (vehicle.status !== 'APPROVED') {
      throw new BadRequestException(`Vehicle status is ${vehicle.status}. Only approved vehicles can enter.`);
    }

    const { data: verification, error } = await this.client
      .from('vehicle_verifications')
      .insert({
        vehicleId: vehicle.id,
        verifiedBy: securityPersonnelId,
        entryTime: new Date(),
        purpose: verifyDto.purpose,
        notes: verifyDto.notes,
      })
      .select('*, vehicle:vehicles(*)')
      .single();

    if (error) throw new BadRequestException(error.message);

    await this.client
      .from('vehicles')
      .update({ lastVerifiedAt: new Date() })
      .eq('id', vehicle.id);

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

    await this.client
      .from('vehicle_verifications')
      .update({ blockchainTxHash: txHash })
      .eq('id', verification.id);

    await this.client.from('audit_logs').insert({
      userId: securityPersonnelId,
      action: 'VEHICLE_ENTRY',
      entityType: 'Vehicle',
      entityId: vehicle.id,
      blockchainTxHash: txHash,
      details: { licensePlate: vehicle.licensePlate }
    });

    this.wsGateway.broadcastVehicleEvent('vehicle-entry', verification);
    return verification;
  }

  async verifyExit(verificationId: string, securityPersonnelId: string) {
    const { data: verification, error: findError } = await this.client
      .from('vehicle_verifications')
      .select('*')
      .eq('id', verificationId)
      .single();

    if (findError || !verification) throw new NotFoundException('Verification record not found');
    if (verification.exitTime) throw new BadRequestException('Vehicle has already exited');

    const { data: updated, error: updateError } = await this.client
      .from('vehicle_verifications')
      .update({ exitTime: new Date() })
      .eq('id', verificationId)
      .select('*, vehicle:vehicles(*)')
      .single();

    if (updateError) throw updateError;

    const txHash = await this.blockchainService.logEvent({
      eventType: 'VEHICLE_EXIT',
      entityType: 'VehicleVerification',
      entityId: verificationId,
      details: { vehicleId: verification.vehicleId, timestamp: new Date().toISOString() },
    });

    await this.client
      .from('vehicle_verifications')
      .update({ blockchainTxHash: txHash })
      .eq('id', verificationId);

    this.wsGateway.broadcastVehicleEvent('vehicle-exit', updated);
    return updated;
  }
}
