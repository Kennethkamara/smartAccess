import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole, AppointmentStatus } from '../common/enums';

@ApiTags('appointments')
@Controller('appointments')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post()
  @ApiOperation({ summary: 'Request an appointment with an official' })
  async create(@Body() createAppointmentDto: CreateAppointmentDto, @Request() req) {
    return this.appointmentsService.create(createAppointmentDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all appointments' })
  @ApiQuery({ name: 'citizenId', required: false, type: String })
  @ApiQuery({ name: 'officialId', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, enum: AppointmentStatus })
  @ApiQuery({ name: 'date', required: false, type: String })
  async findAll(
    @Query('citizenId') citizenId?: string,
    @Query('officialId') officialId?: string,
    @Query('status') status?: AppointmentStatus,
    @Query('date') date?: string,
  ) {
    return this.appointmentsService.findAll({ citizenId, officialId, status, date });
  }

  @Get('my')
  @ApiOperation({ summary: 'Get my appointments' })
  async getMyAppointments(@Request() req) {
    if (req.user.role === UserRole.CITIZEN || req.user.role === UserRole.VISITOR) {
      return this.appointmentsService.findAll({ citizenId: req.user.id });
    } else {
      return this.appointmentsService.findAll({ officialId: req.user.id });
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get appointment by ID' })
  async findOne(@Param('id') id: string) {
    return this.appointmentsService.findOne(id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update appointment status (approve/reject)' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.MINISTRY_ADMIN, UserRole.GOVERNMENT_EMPLOYEE)
  async updateStatus(
    @Param('id') id: string,
    @Body() updateDto: UpdateAppointmentStatusDto,
    @Request() req,
  ) {
    return this.appointmentsService.updateStatus(id, updateDto, req.user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Cancel an appointment' })
  async cancel(@Param('id') id: string, @Request() req) {
    return this.appointmentsService.cancel(id, req.user.id);
  }
}

