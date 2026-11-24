import { IsString, IsUrl, IsOptional, IsInt, Min, Max, IsBoolean, IsObject } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateCampaignDto {
  @ApiPropertyOptional({ example: 'Summer Home Decor 2025' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'modern farmhouse decor' })
  @IsOptional()
  @IsString()
  primaryKeyword?: string;

  @ApiPropertyOptional({ example: 'https://example.com/summer-collection' })
  @IsOptional()
  @IsUrl()
  destinationUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(500)
  pinCountRequested?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  pinterestAccountId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  driveFolderId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autopilotEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  autopilotConfig?: Record<string, any>;
}
