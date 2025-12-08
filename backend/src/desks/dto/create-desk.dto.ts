import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsBoolean, IsArray, IsOptional } from 'class-validator';

export class CreateDeskDto {
  @ApiProperty({ example: 'Ground Floor' })
  @IsString()
  floor: string;

  @ApiProperty({ example: 'Block A' })
  @IsString()
  block: string;

  @ApiProperty({ example: 'D-101' })
  @IsString()
  deskNumber: string;

  @ApiProperty({ example: 'Main Building' })
  @IsString()
  building: string;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiProperty({ example: ['monitor', 'phone', 'power'], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  amenities?: string[];
}

