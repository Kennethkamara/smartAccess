import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class VerifyVehicleDto {
  @ApiProperty({ example: 'ABC-1234', required: false })
  @IsOptional()
  @IsString()
  licensePlate?: string;

  @ApiProperty({ example: 'data:image/png;base64,...', required: false })
  @IsOptional()
  @IsString()
  qrCode?: string;

  @ApiProperty({ example: 'Official business', required: false })
  @IsOptional()
  @IsString()
  purpose?: string;

  @ApiProperty({ example: 'Additional notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

