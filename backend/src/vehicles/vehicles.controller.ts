import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { VerifyVehicleDto } from './dto/verify-vehicle.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole, VehicleStatus } from '../common/enums';

@ApiTags('vehicles')
@Controller('vehicles')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Post()
  @ApiOperation({ summary: 'Register a new vehicle' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.MINISTRY_ADMIN)
  async create(@Body() createVehicleDto: CreateVehicleDto) {
    return this.vehiclesService.create(createVehicleDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all vehicles' })
  @ApiQuery({ name: 'status', required: false, enum: VehicleStatus })
  @ApiQuery({ name: 'ministry', required: false, type: String })
  async findAll(@Query('status') status?: VehicleStatus, @Query('ministry') ministry?: string) {
    return this.vehiclesService.findAll({ status, ministry });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get vehicle by ID' })
  async findOne(@Param('id') id: string) {
    return this.vehiclesService.findOne(id);
  }

  @Get('license/:licensePlate')
  @ApiOperation({ summary: 'Get vehicle by license plate' })
  async findByLicensePlate(@Param('licensePlate') licensePlate: string) {
    return this.vehiclesService.findByLicensePlate(licensePlate);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update vehicle status (Admin only)' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.MINISTRY_ADMIN)
  async updateStatus(@Param('id') id: string, @Body('status') status: VehicleStatus) {
    return this.vehiclesService.updateStatus(id, status);
  }

  @Post('verify-entry')
  @ApiOperation({ summary: 'Verify vehicle entry (Security personnel)' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.SECURITY_PERSONNEL)
  async verifyEntry(@Body() verifyDto: VerifyVehicleDto, @Request() req) {
    return this.vehiclesService.verifyEntry(verifyDto, req.user.id);
  }

  @Post('verify-exit/:verificationId')
  @ApiOperation({ summary: 'Record vehicle exit (Security personnel)' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.SECURITY_PERSONNEL)
  async verifyExit(@Param('verificationId') verificationId: string, @Request() req) {
    return this.vehiclesService.verifyExit(verificationId, req.user.id);
  }
}

