import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsDateString, IsArray, IsOptional } from 'class-validator';

export class CreateMeetingBookingDto {
  @ApiProperty({ example: 'room-id-123' })
  @IsString()
  roomId: string;

  @ApiProperty({ example: 'Team Standup Meeting' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'Weekly team standup to discuss progress', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: '2024-12-20T10:00:00Z' })
  @IsDateString()
  startTime: Date;

  @ApiProperty({ example: '2024-12-20T11:00:00Z' })
  @IsDateString()
  endTime: Date;

  @ApiProperty({ example: ['user-id-1', 'user-id-2'], required: false, description: 'Array of user IDs' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attendees?: string[];

  @ApiProperty({ example: ['external@email.com'], required: false, description: 'Array of external attendee email addresses' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  externalAttendees?: string[];

  @ApiProperty({ example: '1. Review last week progress\n2. Plan for next week', required: false })
  @IsOptional()
  @IsString()
  agenda?: string;
}

