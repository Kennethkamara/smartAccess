import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { google } from 'googleapis';

@Injectable()
export class GoogleMeetService {
  private readonly logger = new Logger(GoogleMeetService.name);
  private calendar: any;

  constructor(private configService: ConfigService) {
    // Initialize calendar safely - never throw errors during construction
    try {
      this.initializeGoogleCalendar();
    } catch (error: any) {
      // Ensure service can always be created, even if Google API fails
      this.logger.error('Critical error during GoogleMeetService construction', error?.message || error);
      this.calendar = null;
    }
  }

  private initializeGoogleCalendar() {
    try {
      const clientEmail = this.configService.get<string>('GOOGLE_SERVICE_ACCOUNT_EMAIL');
      const privateKey = this.configService.get<string>('GOOGLE_PRIVATE_KEY')?.replace(/\\n/g, '\n');

      if (!clientEmail || !privateKey) {
        this.logger.warn('⚠️ Google Calendar API credentials not configured, using fallback mode');
        this.calendar = null;
        return;
      }

      // Validate private key format
      if (!privateKey.includes('BEGIN PRIVATE KEY') || !privateKey.includes('END PRIVATE KEY')) {
        this.logger.warn('⚠️ Google Calendar API private key format invalid, using fallback mode');
        this.calendar = null;
        return;
      }

      try {
        const auth = new google.auth.JWT({
          email: clientEmail,
          key: privateKey,
          scopes: [
            'https://www.googleapis.com/auth/calendar',
            'https://www.googleapis.com/auth/calendar.events',
          ],
        });

        this.calendar = google.calendar({ version: 'v3', auth });
        this.logger.log('✅ Google Calendar API initialized successfully');
      } catch (error: any) {
        this.logger.warn('⚠️ Failed to initialize Google Calendar API, using fallback mode');
        this.logger.warn(`Error: ${error?.message || 'Unknown error'}`);
        this.calendar = null;
      }
    } catch (error: any) {
      this.logger.error('Error during Google Calendar initialization', error?.message || error);
      this.calendar = null;
    }
  }

  /**
   * Generate a Google Meet link (fallback when API is not configured)
   */
  private generateMeetLink(meetingTitle?: string): string {
    // Generate a random meeting code (Google Meet format)
    const chars = 'abcdefghijklmnopqrstuvwxyz';
    let meetingCode = '';
    for (let i = 0; i < 10; i++) {
      meetingCode += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    // Format: https://meet.google.com/xxx-xxxx-xxx
    const formattedCode = `${meetingCode.substring(0, 3)}-${meetingCode.substring(3, 7)}-${meetingCode.substring(7, 10)}`;
    
    return `https://meet.google.com/${formattedCode}`;
  }

  /**
   * Create a Google Meet meeting via Google Calendar API
   * Falls back to generated link if API is not configured
   */
  async createMeeting(
    title: string,
    startTime: Date,
    endTime: Date,
    attendeeEmails?: string[], // Now accepts email addresses directly
  ): Promise<{ meetLink: string; meetingId?: string }> {
    // If Google Calendar API is not configured, use fallback
    if (!this.calendar) {
      const meetLink = this.generateMeetLink(title);
      this.logger.log('Using fallback Google Meet link generation');
      return {
        meetLink,
        meetingId: meetLink.split('/').pop(),
      };
    }

    try {
      const calendarId = this.configService.get<string>('GOOGLE_CALENDAR_ID') || 'primary';
      
      // Prepare attendees list - filter valid email addresses
      const validEmails = (attendeeEmails || []).filter(email => 
        email && typeof email === 'string' && email.includes('@')
      );
      
      // Create calendar event with Google Meet conference
      const event = {
        summary: title,
        description: `Online meeting: ${title}`,
        start: {
          dateTime: startTime.toISOString(),
          timeZone: this.configService.get<string>('TZ') || 'UTC',
        },
        end: {
          dateTime: endTime.toISOString(),
          timeZone: this.configService.get<string>('TZ') || 'UTC',
        },
        attendees: validEmails.map((email) => ({ email })),
        conferenceData: {
          createRequest: {
            requestId: `meet-${Date.now()}-${Math.random().toString(36).substring(7)}`,
            conferenceSolutionKey: {
              type: 'hangoutsMeet',
            },
          },
        },
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'email', minutes: 24 * 60 }, // 24 hours before
            { method: 'popup', minutes: 15 }, // 15 minutes before
          ],
        },
      };

      const response = await this.calendar.events.insert({
        calendarId,
        requestBody: event,
        conferenceDataVersion: 1,
        sendUpdates: validEmails.length > 0 ? 'all' : 'none',
      });

      const meetLink = response.data.conferenceData?.entryPoints?.[0]?.uri;
      const meetingId = response.data.id;

      if (meetLink) {
        this.logger.log(`✅ Created Google Meet meeting: ${meetLink}`);
        return {
          meetLink,
          meetingId,
        };
      } else {
        throw new Error('Google Meet link not found in response');
      }
    } catch (error: any) {
      this.logger.error('Failed to create Google Meet via API, using fallback', error.message);
      // Fallback to generated link
      const meetLink = this.generateMeetLink(title);
      return {
        meetLink,
        meetingId: meetLink.split('/').pop(),
      };
    }
  }

  /**
   * Get meeting details from Google Calendar API
   */
  async getMeetingDetails(meetingId: string): Promise<any> {
    if (!this.calendar) {
      return {
        id: meetingId,
        link: `https://meet.google.com/${meetingId}`,
      };
    }

    try {
      const calendarId = this.configService.get<string>('GOOGLE_CALENDAR_ID') || 'primary';
      const response = await this.calendar.events.get({
        calendarId,
        eventId: meetingId,
      });

      const meetLink = response.data.conferenceData?.entryPoints?.[0]?.uri;
      
      return {
        id: meetingId,
        link: meetLink || `https://meet.google.com/${meetingId}`,
        summary: response.data.summary,
        start: response.data.start,
        end: response.data.end,
      };
    } catch (error: any) {
      this.logger.error('Failed to get meeting details from Google Calendar', error.message);
      return {
        id: meetingId,
        link: `https://meet.google.com/${meetingId}`,
      };
    }
  }

  /**
   * Delete a Google Meet meeting
   */
  async deleteMeeting(meetingId: string): Promise<void> {
    if (!this.calendar) {
      this.logger.warn('Cannot delete meeting: Google Calendar API not configured');
      return;
    }

    try {
      const calendarId = this.configService.get<string>('GOOGLE_CALENDAR_ID') || 'primary';
      await this.calendar.events.delete({
        calendarId,
        eventId: meetingId,
      });
      this.logger.log(`✅ Deleted Google Meet meeting: ${meetingId}`);
    } catch (error: any) {
      this.logger.error('Failed to delete meeting from Google Calendar', error.message);
      throw error;
    }
  }
}

