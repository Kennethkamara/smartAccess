import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { NotificationsService } from '../notifications/notifications.service';
import { FacilityWebSocketGateway } from '../websocket/websocket.gateway';
import { GoogleMeetService } from './google-meet.service';
import { CreateMeetingRoomDto } from './dto/create-meeting-room.dto';
import { CreateMeetingBookingDto } from './dto/create-meeting-booking.dto';
import { CreateOnlineMeetingDto } from './dto/create-online-meeting.dto';
import { BookingStatus } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class MeetingsService {
  private readonly logger = new Logger(MeetingsService.name);

  constructor(
    private prisma: PrismaService,
    private blockchainService: BlockchainService,
    private notificationsService: NotificationsService,
    private wsGateway: FacilityWebSocketGateway,
    private googleMeetService: GoogleMeetService,
  ) {}

  async createRoom(createRoomDto: CreateMeetingRoomDto) {
    const webrtcRoomId = uuidv4();

    return this.prisma.meetingRoom.create({
      data: {
        ...createRoomDto,
        webrtcRoomId,
      },
    });
  }

  async findAllRooms(available?: boolean) {
    const where = available !== undefined ? { isAvailable: available } : {};
    return this.prisma.meetingRoom.findMany({
      where,
      include: {
        _count: {
          select: {
            bookings: {
              where: {
                status: 'CONFIRMED',
                startTime: {
                  gte: new Date(),
                },
              },
            },
          },
        },
      },
    });
  }

  async findOneRoom(id: string) {
    const room = await this.prisma.meetingRoom.findUnique({
      where: { id },
      include: {
        bookings: {
          where: {
            status: 'CONFIRMED',
            startTime: {
              gte: new Date(),
            },
          },
          orderBy: {
            startTime: 'asc',
          },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!room) {
      throw new NotFoundException('Meeting room not found');
    }

    return room;
  }

  async createBooking(createBookingDto: CreateMeetingBookingDto, userId: string) {
    const room = await this.prisma.meetingRoom.findUnique({
      where: { id: createBookingDto.roomId },
    });

    if (!room) {
      throw new NotFoundException('Meeting room not found');
    }

    if (!room.isAvailable) {
      throw new BadRequestException('Meeting room is not available');
    }

    // Check for conflicts
    const conflictingBooking = await this.prisma.meetingBooking.findFirst({
      where: {
        roomId: createBookingDto.roomId,
        status: 'CONFIRMED',
        OR: [
          {
            startTime: {
              lte: createBookingDto.endTime,
            },
            endTime: {
              gte: createBookingDto.startTime,
            },
          },
        ],
      },
    });

    if (conflictingBooking) {
      throw new BadRequestException('Meeting room is already booked for this time slot');
    }

    const videoConferenceId = room.videoEnabled ? room.webrtcRoomId : null;

    const booking = await this.prisma.meetingBooking.create({
      data: {
        userId,
        roomId: createBookingDto.roomId,
        title: createBookingDto.title,
        description: createBookingDto.description,
        startTime: createBookingDto.startTime,
        endTime: createBookingDto.endTime,
        attendees: createBookingDto.attendees || [],
        agenda: createBookingDto.agenda,
        status: 'CONFIRMED',
        meetingType: 'PHYSICAL',
        isOnline: false,
        videoConferenceId,
      },
      include: {
        room: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    // Log to blockchain
    const txHash = await this.blockchainService.logEvent({
      eventType: 'MEETING_BOOKED',
      entityType: 'MeetingBooking',
      entityId: booking.id,
      details: {
        userId,
        roomId: createBookingDto.roomId,
        startTime: createBookingDto.startTime,
        endTime: createBookingDto.endTime,
      },
    });

    await this.prisma.meetingBooking.update({
      where: { id: booking.id },
      data: { blockchainTxHash: txHash },
    });

    // Send notifications to attendees (system users + external emails)
    const attendeeUserIds = createBookingDto.attendees || [];
    const externalAttendeeEmails = Array.isArray(createBookingDto.externalAttendees)
      ? createBookingDto.externalAttendees.filter(email => email && email.includes('@'))
      : [];

    let allAttendeeEmails: string[] = [...externalAttendeeEmails];

    if (attendeeUserIds.length > 0) {
      try {
        const attendeeUsers = await this.prisma.user.findMany({
          where: {
            id: {
              in: attendeeUserIds,
            },
          },
          select: { email: true },
        });
        allAttendeeEmails = [...allAttendeeEmails, ...attendeeUsers.map(u => u.email)];
      } catch (error: any) {
        this.logger.warn('Error fetching attendee emails for notifications', error?.message);
      }
    }

    // Send emails asynchronously (don't block the response)
    if (allAttendeeEmails.length > 0) {
      Promise.all(
        allAttendeeEmails.map(async (email) => {
          try {
            await this.notificationsService.sendEmail({
              to: email,
              subject: `Meeting Invitation: ${createBookingDto.title}`,
              text: `You have been invited to a meeting: ${createBookingDto.title} on ${new Date(createBookingDto.startTime).toLocaleString()}`,
            });
          } catch (emailError: any) {
            this.logger.warn(`Failed to send email to ${email}`, emailError?.message);
          }
        })
      ).catch((error) => {
        this.logger.warn('Error sending attendee notifications', error?.message);
      });
    }

    // Broadcast via WebSocket
    this.wsGateway.broadcastMeetingEvent('meeting-booked', booking);

    return booking;
  }

  async getUserBookings(userId: string) {
    try {
      const bookings = await this.prisma.meetingBooking.findMany({
        where: {
          OR: [
            { userId },
            {
              attendees: {
                has: userId,
              },
            },
          ],
        },
        include: {
          room: {
            select: {
              id: true,
              name: true,
              building: true,
              floor: true,
              capacity: true,
              amenities: true,
            },
          },
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: {
          startTime: 'desc',
        },
      });
      return bookings;
    } catch (error: any) {
      this.logger.error('Error fetching user bookings', error?.message || error);
      throw error;
    }
  }

  async cancelBooking(bookingId: string, userId: string) {
    const booking = await this.prisma.meetingBooking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new BadRequestException('You can only cancel your own bookings');
    }

    const cancelled = await this.prisma.meetingBooking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED' },
    });

    // Broadcast via WebSocket
    this.wsGateway.broadcastMeetingEvent('meeting-cancelled', cancelled);

    return cancelled;
  }

  async updateMinutes(bookingId: string, minutes: string, userId: string) {
    const booking = await this.prisma.meetingBooking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new BadRequestException('You can only update minutes for your own meetings');
    }

    return this.prisma.meetingBooking.update({
      where: { id: bookingId },
      data: { minutes },
    });
  }

  async createOnlineMeeting(createOnlineMeetingDto: CreateOnlineMeetingDto, userId: string) {
    let googleMeetLink: string | null = null;
    let videoConferenceId: string | null = null;

    // Ensure attendees is always an array
    const attendeeUserIds = Array.isArray(createOnlineMeetingDto.attendees) 
      ? createOnlineMeetingDto.attendees 
      : [];
    
    // Get external attendee emails
    const externalAttendeeEmails = Array.isArray(createOnlineMeetingDto.externalAttendees)
      ? createOnlineMeetingDto.externalAttendees.filter(email => email && email.includes('@'))
      : [];

    // Convert user IDs to emails for Google Meet
    let attendeeEmails: string[] = [...externalAttendeeEmails];
    
    if (attendeeUserIds.length > 0) {
      try {
        const users = await this.prisma.user.findMany({
          where: { id: { in: attendeeUserIds } },
          select: { email: true },
        });
        attendeeEmails = [...attendeeEmails, ...users.map(u => u.email)];
      } catch (error: any) {
        this.logger.warn('Error fetching user emails for attendees', error?.message);
      }
    }

    if (createOnlineMeetingDto.useGoogleMeet) {
      try {
        // Create Google Meet meeting with email addresses
        const meetData = await this.googleMeetService.createMeeting(
          createOnlineMeetingDto.title,
          createOnlineMeetingDto.startTime,
          createOnlineMeetingDto.endTime,
          attendeeEmails, // Pass emails, not user IDs
        );
        googleMeetLink = meetData.meetLink;
        videoConferenceId = meetData.meetingId || null;
      } catch (error: any) {
        this.logger.error('Failed to create Google Meet meeting, using fallback', error?.message || error);
        // Fallback to generated link
        videoConferenceId = uuidv4();
      }
    } else {
      // Use WebRTC room ID
      videoConferenceId = uuidv4();
    }

    const booking = await this.prisma.meetingBooking.create({
      data: {
        userId,
        roomId: null, // No physical room for online meetings
        title: createOnlineMeetingDto.title,
        description: createOnlineMeetingDto.description,
        startTime: new Date(createOnlineMeetingDto.startTime),
        endTime: new Date(createOnlineMeetingDto.endTime),
        attendees: attendeeUserIds, // Store user IDs only
        agenda: createOnlineMeetingDto.agenda,
        status: 'CONFIRMED',
        meetingType: 'ONLINE',
        isOnline: true,
        videoConferenceId,
        googleMeetLink,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    // Log to blockchain
    const txHash = await this.blockchainService.logEvent({
      eventType: 'ONLINE_MEETING_CREATED',
      entityType: 'MeetingBooking',
      entityId: booking.id,
      details: {
        userId,
        title: createOnlineMeetingDto.title,
        startTime: createOnlineMeetingDto.startTime,
        endTime: createOnlineMeetingDto.endTime,
        isOnline: true,
      },
    });

    await this.prisma.meetingBooking.update({
      where: { id: booking.id },
      data: { blockchainTxHash: txHash },
    });

    // Send notifications to all attendees (system users + external emails) - non-blocking
    if (attendeeEmails.length > 0) {
      this.logger.log(`Sending meeting invitations to ${attendeeEmails.length} attendees`);
      
      // Send emails asynchronously (don't block the response)
      Promise.all(
        attendeeEmails.map(async (email) => {
          try {
            const emailContent = `You have been invited to an online meeting: ${createOnlineMeetingDto.title}

Date & Time: ${new Date(createOnlineMeetingDto.startTime).toLocaleString()}
${createOnlineMeetingDto.description ? `Description: ${createOnlineMeetingDto.description}` : ''}
${createOnlineMeetingDto.agenda ? `Agenda: ${createOnlineMeetingDto.agenda}` : ''}

${googleMeetLink ? `Join via Google Meet: ${googleMeetLink}` : `Meeting ID: ${videoConferenceId}`}

${googleMeetLink ? '' : 'A meeting link will be provided closer to the meeting time.'}`;

            await this.notificationsService.sendEmail({
              to: email,
              subject: `Online Meeting Invitation: ${createOnlineMeetingDto.title}`,
              text: emailContent,
            });
            
            this.logger.log(`✅ Sent invitation email to ${email}`);
          } catch (emailError: any) {
            this.logger.error(`❌ Failed to send email to ${email}`, emailError?.message || emailError);
          }
        })
      ).catch((error) => {
        this.logger.error('Error sending attendee notifications', error?.message || error);
      });
    } else {
      this.logger.log('No attendees to notify');
    }

    // Broadcast via WebSocket
    this.wsGateway.broadcastMeetingEvent('online-meeting-created', booking);

    return booking;
  }

  async getOnlineMeetings(userId: string) {
    try {
      if (!userId) {
        this.logger.warn('getOnlineMeetings called without userId');
        return [];
      }

      // Test database connection first with timeout
      try {
        await Promise.race([
          this.prisma.$queryRaw`SELECT 1`,
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Database connection timeout')), 5000)
          ),
        ]);
      } catch (dbError: any) {
        this.logger.error('Database connection failed:', dbError?.message || dbError);
        this.logger.error('This usually means the database is not running or DATABASE_URL is incorrect');
        return [];
      }

      // Split the query into two parts to avoid complex OR with array operations
      // First, get meetings where user is the creator
      const meetingsAsCreator = await this.prisma.meetingBooking.findMany({
        where: {
          isOnline: true,
          userId: userId,
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: {
          startTime: 'desc',
        },
      });

      // Second, get meetings where user is in attendees (only if attendees array exists)
      let meetingsAsAttendee: any[] = [];
      try {
        meetingsAsAttendee = await this.prisma.meetingBooking.findMany({
          where: {
            isOnline: true,
            userId: { not: userId }, // Exclude meetings where user is creator (already fetched)
            attendees: {
              has: userId,
            },
          },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
          orderBy: {
            startTime: 'desc',
          },
        });
      } catch (attendeeQueryError: any) {
        // If the attendees query fails, just log and continue with creator meetings
        this.logger.warn('Error fetching meetings as attendee:', attendeeQueryError?.message);
      }

      // Combine and deduplicate meetings
      const allMeetings = [...meetingsAsCreator, ...meetingsAsAttendee];
      const uniqueMeetings = allMeetings.filter((meeting, index, self) =>
        index === self.findIndex(m => m.id === meeting.id)
      );

      // Filter out any meetings with null user and ensure all required fields exist
      const validMeetings = uniqueMeetings
        .filter(meeting => meeting.user !== null)
        .map(meeting => ({
          ...meeting,
          // Ensure dates are properly formatted
          startTime: meeting.startTime ? new Date(meeting.startTime) : meeting.startTime,
          endTime: meeting.endTime ? new Date(meeting.endTime) : meeting.endTime,
          // Ensure attendees is always an array
          attendees: Array.isArray(meeting.attendees) ? meeting.attendees : [],
        }))
        .sort((a, b) => {
          // Sort by startTime descending
          const aTime = a.startTime ? new Date(a.startTime).getTime() : 0;
          const bTime = b.startTime ? new Date(b.startTime).getTime() : 0;
          return bTime - aTime;
        });
      
      return validMeetings;
    } catch (error: any) {
      // Log detailed error information
      this.logger.error('Error fetching online meetings', error?.message || error);
      this.logger.error('Error code:', error?.code);
      this.logger.error('Error name:', error?.name);
      
      // If it's a Prisma error, provide more context
      if (error?.code) {
        this.logger.error('Prisma error code:', error.code);
        if (error.meta) {
          this.logger.error('Prisma error meta:', JSON.stringify(error.meta, null, 2));
        }
      }
      
      // Log stack trace only in development
      if (process.env.NODE_ENV === 'development') {
        this.logger.error('Stack trace:', error?.stack);
      }
      
      // Always return empty array instead of throwing to prevent 500 errors
      // The frontend already handles empty arrays gracefully
      this.logger.warn('Returning empty array due to error - check logs above for details');
      return [];
    }
  }
}

