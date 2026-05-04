import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { VisitorStatus } from '../../common/enums';

export class UpdateVisitorStatusDto {
  @ApiProperty({ enum: VisitorStatus })
  @IsEnum(VisitorStatus)
  status: VisitorStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  rejectionReason?: string;

  @ApiProperty({ required: false, description: 'QR code for verification during check-in' })
  @IsOptional()
  @IsString()
  qrCode?: string;
}

