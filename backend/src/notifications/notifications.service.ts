import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import * as twilio from 'twilio';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private emailTransporter: nodemailer.Transporter | null = null;
  private twilioClient: twilio.Twilio | null = null;

  constructor(private configService: ConfigService) {
    // Initialize email transporter
    const smtpHost = this.configService.get<string>('SMTP_HOST');
    const smtpUser = this.configService.get<string>('SMTP_USER');
    const smtpPass = this.configService.get<string>('SMTP_PASS');

    if (smtpHost && smtpUser && smtpPass) {
      this.emailTransporter = nodemailer.createTransport({
        host: smtpHost,
        port: this.configService.get<number>('SMTP_PORT') || 587,
        secure: false,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      this.logger.log('Email transporter initialized');
    } else {
      this.logger.warn('SMTP credentials not configured - email notifications disabled');
    }

    // Initialize Twilio client
    const twilioSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
    const twilioToken = this.configService.get<string>('TWILIO_AUTH_TOKEN');

    // Validate Twilio credentials before initializing
    if (twilioSid && twilioToken && twilioSid.trim() !== '' && twilioToken.trim() !== '' && twilioSid.startsWith('AC')) {
      try {
        this.twilioClient = twilio(twilioSid, twilioToken);
        this.logger.log('Twilio client initialized');
      } catch (error) {
        this.logger.warn(`Twilio initialization failed: ${error.message} - SMS notifications disabled`);
      }
    } else {
      this.logger.warn('Twilio credentials not configured or invalid - SMS notifications disabled');
    }
  }

  async sendEmail(options: { to: string; subject: string; text: string; html?: string }) {
    if (!this.emailTransporter) {
      this.logger.warn('Email not sent - SMTP not configured');
      return;
    }

    try {
      const from = this.configService.get<string>('SMTP_FROM') || 'noreply@sierra-leone.gov.sl';

      await this.emailTransporter.sendMail({
        from,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html || options.text,
      });

      this.logger.log(`Email sent to ${options.to}`);
    } catch (error) {
      this.logger.error(`Failed to send email: ${error.message}`);
      throw error;
    }
  }

  async sendSMS(to: string, message: string) {
    if (!this.twilioClient) {
      this.logger.warn('SMS not sent - Twilio not configured');
      return;
    }

    try {
      const from = this.configService.get<string>('TWILIO_PHONE_NUMBER');

      if (!from) {
        throw new Error('TWILIO_PHONE_NUMBER not configured');
      }

      await this.twilioClient.messages.create({
        body: message,
        from,
        to,
      });

      this.logger.log(`SMS sent to ${to}`);
    } catch (error) {
      this.logger.error(`Failed to send SMS: ${error.message}`);
      throw error;
    }
  }
}

