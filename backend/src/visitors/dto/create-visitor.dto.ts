import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, IsDateString, IsOptional, IsUrl } from 'class-validator';

export class CreateVisitorDto {
  @ApiProperty({ example: 'visitor@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'John' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  lastName: string;

  @ApiProperty({ example: '+23212345678' })
  @IsString()
  phone: string;

  @ApiProperty({ example: 'SL123456789', required: false })
  @IsOptional()
  @IsString()
  nin?: string;

  @ApiProperty({ example: 'A1234567', required: false })
  @IsOptional()
  @IsString()
  passport?: string;

  @ApiProperty({ example: 'Meeting with Minister' })
  @IsString()
  purpose: string;

  @ApiProperty({ example: 'Jane Smith' })
  @IsString()
  hostName: string;

  @ApiProperty({ example: 'jane.smith@ministry.gov.sl' })
  @IsEmail()
  hostEmail: string;

  @ApiProperty({ example: '+23212345679' })
  @IsString()
  hostPhone: string;

  @ApiProperty({ example: 'Ministry of Health' })
  @IsString()
  ministry: string;

  @ApiProperty({ example: 'IT Department', required: false })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiProperty({ example: '2024-12-20' })
  @IsDateString()
  expectedDate: string;

  @ApiProperty({ example: '10:00 AM' })
  @IsString()
  expectedTime: string;

  @ApiProperty({ example: 'https://example.com/id-document.jpg', required: false })
  @IsOptional()
  @IsUrl()
  idDocumentUrl?: string;
}

