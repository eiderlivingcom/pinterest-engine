import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  IsBoolean,
  IsArray,
  ArrayMinSize,
  IsIn,
} from 'class-validator';

export class ConnectPinterestDto {
  @ApiProperty({ description: 'OAuth authorization code' })
  @IsString()
  code: string;

  @ApiProperty({ description: 'OAuth redirect URI used in authorization' })
  @IsString()
  redirectUri: string;
}

export class SchedulePinDto {
  @ApiProperty({ description: 'Pin ID' })
  @IsNumber()
  pinId: number;

  @ApiPropertyOptional({ description: 'Board ID override' })
  @IsNumber()
  @IsOptional()
  boardId?: number;

  @ApiPropertyOptional({ description: 'Scheduled time (ISO 8601)' })
  @IsString()
  @IsOptional()
  scheduledAt?: string;

  @ApiPropertyOptional({ description: 'Publish method', enum: ['api', 'extension'] })
  @IsString()
  @IsOptional()
  @IsIn(['api', 'extension'])
  publishMethod?: string;
}

export class BulkScheduleDto {
  @ApiProperty({ description: 'Pin IDs', type: [Number] })
  @IsArray()
  @ArrayMinSize(1)
  @IsNumber({}, { each: true })
  pinIds: number[];

  @ApiPropertyOptional({ description: 'Scheduled start time (ISO 8601)' })
  @IsString()
  @IsOptional()
  scheduledAt?: string;

  @ApiPropertyOptional({ description: 'Interval minutes between pins' })
  @IsNumber()
  @IsOptional()
  intervalMinutes?: number;
}

export class UpdateScheduleDto {
  @ApiPropertyOptional({ description: 'Timezone' })
  @IsString()
  @IsOptional()
  timezone?: string;

  @ApiPropertyOptional({ description: 'Max pins per day' })
  @IsNumber()
  @IsOptional()
  maxPinsPerDay?: number;

  @ApiPropertyOptional({ description: 'Min interval between pins in minutes' })
  @IsNumber()
  @IsOptional()
  minIntervalMinutes?: number;

  @ApiPropertyOptional({ description: 'Preferred hours (0-23 array)' })
  @IsArray()
  @IsOptional()
  preferredHours?: number[];

  @ApiPropertyOptional({ description: 'Active days (0=Sun, 6=Sat)' })
  @IsArray()
  @IsOptional()
  activeDays?: number[];

  @ApiPropertyOptional({ description: 'Is active' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class RetryPublishDto {
  @ApiProperty({ description: 'Queue item ID' })
  @IsNumber()
  queueItemId: number;
}
