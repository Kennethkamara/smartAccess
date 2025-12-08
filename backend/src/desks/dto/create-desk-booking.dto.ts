import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsDateString, IsInt, IsOptional, Min } from 'class-validator';

export class CreateDeskBookingDto {
  @ApiProperty({ example: 'desk-id-123' })
  @IsString()
  deskId: string;

  @ApiProperty({ example: '2024-12-20' })
  @IsDateString()
  bookingDate: Date;

  @ApiProperty({ example: '2024-12-20T09:00:00Z' })
  @IsDateString()
  startTime: Date;

  @ApiProperty({ example: '2024-12-20T17:00:00Z' })
  @IsDateString()
  endTime: Date;

  @ApiProperty({ example: 0, required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  priority?: number;
}

