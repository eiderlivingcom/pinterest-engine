import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  IsIn,
  IsArray,
  ArrayMinSize,
} from 'class-validator';

export class ApproveRejectDto {
  @ApiProperty({ description: 'Pin ID' })
  @IsNumber()
  pinId: number;

  @ApiProperty({ enum: ['approved', 'rejected'] })
  @IsString()
  @IsIn(['approved', 'rejected'])
  action: string;
}

export class BulkApprovalDto {
  @ApiProperty({ description: 'Pin IDs', type: [Number] })
  @IsArray()
  @ArrayMinSize(1)
  @IsNumber({}, { each: true })
  pinIds: number[];

  @ApiProperty({ enum: ['approved', 'rejected'] })
  @IsString()
  @IsIn(['approved', 'rejected'])
  action: string;
}

export class BulkBoardAssignDto {
  @ApiProperty({ description: 'Pin IDs', type: [Number] })
  @IsArray()
  @ArrayMinSize(1)
  @IsNumber({}, { each: true })
  pinIds: number[];

  @ApiProperty({ description: 'Board ID to assign' })
  @IsNumber()
  boardId: number;
}

export class BulkScheduleDto {
  @ApiProperty({ description: 'Pin IDs', type: [Number] })
  @IsArray()
  @ArrayMinSize(1)
  @IsNumber({}, { each: true })
  pinIds: number[];

  @ApiPropertyOptional({ description: 'Scheduled publish time (ISO 8601)' })
  @IsString()
  @IsOptional()
  scheduledAt?: string;
}

export class RegenerateSeoDto {
  @ApiProperty({ description: 'Pin ID' })
  @IsNumber()
  pinId: number;

  @ApiPropertyOptional({ description: 'AI provider override', enum: ['gemini', 'openai'] })
  @IsString()
  @IsOptional()
  @IsIn(['gemini', 'openai'])
  providerOverride?: string;
}
