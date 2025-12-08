import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, IsDateString, IsOptional, IsUrl } from 'class-validator';

export class CreateVehicleDto {
  @ApiProperty({ example: 'ABC-1234' })
  @IsString()
  licensePlate: string;

  @ApiProperty({ example: 'car' })
  @IsString()
  vehicleType: string;

  @ApiProperty({ example: 'Toyota' })
  @IsString()
  make: string;

  @ApiProperty({ example: 'Camry' })
  @IsString()
  model: string;

  @ApiProperty({ example: 2020 })
  @IsInt()
  year: number;

  @ApiProperty({ example: 'Blue' })
  @IsString()
  color: string;

  @ApiProperty({ example: 'John Doe' })
  @IsString()
  ownerName: string;

  @ApiProperty({ example: 'john.doe@ministry.gov.sl' })
  @IsString()
  ownerEmail: string;

  @ApiProperty({ example: '+23212345678' })
  @IsString()
  ownerPhone: string;

  @ApiProperty({ example: 'Ministry of Health' })
  @IsString()
  ministry: string;

  @ApiProperty({ example: 'IT Department', required: false })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiProperty({ example: '2025-12-31', required: false })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @ApiProperty({ example: 'https://example.com/registration.pdf', required: false })
  @IsOptional()
  @IsUrl()
  registrationDocumentUrl?: string;

  @ApiProperty({ example: 'https://example.com/insurance.pdf', required: false })
  @IsOptional()
  @IsUrl()
  insuranceUrl?: string;
}

