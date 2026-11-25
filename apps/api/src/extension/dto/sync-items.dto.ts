import { IsArray, IsString, IsOptional, IsNumber, IsUUID, ValidateNested, IsIn, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

class CollectedItemDto {
  @ApiProperty({ enum: ['keyword', 'pin', 'board'] })
  @IsIn(['keyword', 'pin', 'board'])
  type: string;

  @ApiProperty()
  @IsObject()
  data: Record<string, any>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pinterestUrl?: string;

  @ApiProperty()
  @IsString()
  collectedAt: string;
}

export class SyncItemsDto {
  @ApiProperty()
  @IsUUID()
  deviceId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  campaignId?: number;

  @ApiProperty({ type: [CollectedItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CollectedItemDto)
  items: CollectedItemDto[];
}
