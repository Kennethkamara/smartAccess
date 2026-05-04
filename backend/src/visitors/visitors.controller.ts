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
import { VisitorsService } from './visitors.service';
import { CreateVisitorDto } from './dto/create-visitor.dto';
import { UpdateVisitorStatusDto } from './dto/update-visitor-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole, VisitorStatus } from '../common/enums';

@ApiTags('visitors')
@Controller('visitors')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class VisitorsController {
  constructor(private readonly visitorsService: VisitorsService) {}

  @Post()
  @ApiOperation({ summary: 'Register a new visitor' })
  async create(@Body() createVisitorDto: CreateVisitorDto, @Request() req) {
    return this.visitorsService.create(createVisitorDto, req.user.id);
  }

  @Get('my')
  @ApiOperation({ summary: 'Get my visitor registrations' })
  async findMyRegistrations(@Request() req) {
    return this.visitorsService.findMyRegistrations(req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all visitor registrations' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.MINISTRY_ADMIN, UserRole.SECURITY_PERSONNEL)
  @ApiQuery({ name: 'status', required: false, enum: VisitorStatus })
  @ApiQuery({ name: 'date', required: false, type: String })
  async findAll(
    @Query('status') status?: VisitorStatus,
    @Query('date') date?: string,
  ) {
    return this.visitorsService.findAll({ status, date });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get visitor registration by ID' })
  async findOne(@Param('id') id: string) {
    return this.visitorsService.findOne(id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update visitor status (check-in/check-out/approve/reject)' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.MINISTRY_ADMIN, UserRole.SECURITY_PERSONNEL)
  async updateStatus(
    @Param('id') id: string,
    @Body() updateDto: UpdateVisitorStatusDto,
    @Request() req,
  ) {
    return this.visitorsService.updateStatus(id, updateDto, req.user.id);
  }

  @Post('verify-qr')
  @ApiOperation({ summary: 'Verify visitor QR code (Security personnel)' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.SECURITY_PERSONNEL)
  async verifyQrCode(@Body('qrCode') qrCode: string) {
    return this.visitorsService.verifyQrCode(qrCode);
  }
}

