import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, IsBoolean, IsArray, IsOptional } from 'class-validator';

export class CreateMeetingRoomDto {
  @ApiProperty({ example: 'Conference Room A' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'Main Building' })
  @IsString()
  building: string;

  @ApiProperty({ example: '2nd Floor' })
  @IsString()
  floor: string;

  @ApiProperty({ example: 20 })
  @IsInt()
  capacity: number;

  @ApiProperty({ example: ['projector', 'whiteboard', 'video'], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  amenities?: string[];

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  videoEnabled?: boolean;
}

