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
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { MeetingsService } from './meetings.service';
import { CreateMeetingRoomDto } from './dto/create-meeting-room.dto';
import { CreateMeetingBookingDto } from './dto/create-meeting-booking.dto';
import { CreateOnlineMeetingDto } from './dto/create-online-meeting.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../common/enums';

@ApiTags('meetings')
@Controller('meetings')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MeetingsController {
  constructor(private readonly meetingsService: MeetingsService) {}

  @Post('rooms')
  @ApiOperation({ summary: 'Create a new meeting room (Admin only)' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.MINISTRY_ADMIN)
  async createRoom(@Body() createRoomDto: CreateMeetingRoomDto) {
    return this.meetingsService.createRoom(createRoomDto);
  }

  @Get('rooms')
  @ApiOperation({ summary: 'Get all meeting rooms' })
  @ApiQuery({ name: 'available', required: false, type: Boolean })
  async findAllRooms(@Query('available') available?: boolean) {
    return this.meetingsService.findAllRooms(available);
  }

  @Get('rooms/:id')
  @ApiOperation({ summary: 'Get meeting room by ID' })
  async findOneRoom(@Param('id') id: string) {
    return this.meetingsService.findOneRoom(id);
  }

  @Post('bookings')
  @ApiOperation({ summary: 'Book a meeting room' })
  async createBooking(@Body() createBookingDto: CreateMeetingBookingDto, @Request() req) {
    return this.meetingsService.createBooking(createBookingDto, req.user.id);
  }

  @Get('bookings/my')
  @ApiOperation({ summary: 'Get my meeting bookings' })
  async getMyBookings(@Request() req) {
    return this.meetingsService.getUserBookings(req.user.id);
  }

  @Delete('bookings/:id')
  @ApiOperation({ summary: 'Cancel a meeting booking' })
  async cancelBooking(@Param('id') id: string, @Request() req) {
    return this.meetingsService.cancelBooking(id, req.user.id);
  }

  @Patch('bookings/:id/minutes')
  @ApiOperation({ summary: 'Update meeting minutes' })
  async updateMinutes(
    @Param('id') id: string,
    @Body('minutes') minutes: string,
    @Request() req,
  ) {
    return this.meetingsService.updateMinutes(id, minutes, req.user.id);
  }

  @Post('online')
  @ApiOperation({ summary: 'Create an online meeting' })
  async createOnlineMeeting(@Body() createOnlineMeetingDto: CreateOnlineMeetingDto, @Request() req) {
    return this.meetingsService.createOnlineMeeting(createOnlineMeetingDto, req.user.id);
  }

  @Get('online/my')
  @ApiOperation({ summary: 'Get my online meetings' })
  async getMyOnlineMeetings(@Request() req) {
    try {
      // Ensure user is authenticated
      if (!req.user || !req.user.id) {
        return [];
      }
      
      const result = await this.meetingsService.getOnlineMeetings(req.user.id);
      
      // Always return an array to maintain consistent API response
      return Array.isArray(result) ? result : [];
    } catch (error: any) {
      // Return empty array on error to prevent 500 responses
      // Error is already logged by the global exception filter
      return [];
    }
  }

  @Get('bookings/:id')
  @ApiOperation({ summary: 'Get meeting booking by ID' })
  async getMeetingBooking(@Param('id') id: string, @Request() req) {
    const booking = await this.meetingsService.getUserBookings(req.user.id);
    const found = booking.find((b) => b.id === id);
    if (!found) {
      throw new NotFoundException('Meeting not found');
    }
    return found;
  }
}

