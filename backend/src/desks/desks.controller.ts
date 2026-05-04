import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { DesksService } from './desks.service';
import { CreateDeskDto } from './dto/create-desk.dto';
import { CreateDeskBookingDto } from './dto/create-desk-booking.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../common/enums';

@ApiTags('desks')
@Controller('desks')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DesksController {
  constructor(private readonly desksService: DesksService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new desk (Admin only)' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.MINISTRY_ADMIN)
  async createDesk(@Body() createDeskDto: CreateDeskDto) {
    return this.desksService.createDesk(createDeskDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all desks' })
  @ApiQuery({ name: 'available', required: false, type: Boolean })
  async findAllDesks(@Query('available') available?: boolean) {
    return this.desksService.findAllDesks(available);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get desk by ID' })
  async findOneDesk(@Param('id') id: string) {
    return this.desksService.findOneDesk(id);
  }

  @Post('bookings')
  @ApiOperation({ summary: 'Book a desk' })
  async createBooking(@Body() createBookingDto: CreateDeskBookingDto, @Request() req) {
    return this.desksService.createBooking(createBookingDto, req.user.id);
  }

  @Get('bookings/my')
  @ApiOperation({ summary: 'Get my desk bookings' })
  async getMyBookings(@Request() req) {
    return this.desksService.getUserBookings(req.user.id);
  }

  @Delete('bookings/:id')
  @ApiOperation({ summary: 'Cancel a desk booking' })
  async cancelBooking(@Param('id') id: string, @Request() req) {
    return this.desksService.cancelBooking(id, req.user.id);
  }
}

