import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsDateString, IsInt, IsOptional, Min } from 'class-validator';

export class CreateAppointmentDto {
  @ApiProperty({ example: 'official-id-123' })
  @IsString()
  officialId: string;

  @ApiProperty({ example: 'Ministry of Health' })
  @IsString()
  ministry: string;

  @ApiProperty({ example: 'IT Department', required: false })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiProperty({ example: 'Discuss project proposal' })
  @IsString()
  purpose: string;

  @ApiProperty({ example: 'I would like to discuss the new IT infrastructure project', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: '2024-12-20' })
  @IsDateString()
  appointmentDate: Date;

  @ApiProperty({ example: '10:00 AM' })
  @IsString()
  appointmentTime: string;

  @ApiProperty({ example: 30, required: false })
  @IsOptional()
  @IsInt()
  @Min(15)
  duration?: number;
}

