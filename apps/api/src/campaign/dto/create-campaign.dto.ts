import { IsString, IsUrl, IsOptional, IsInt, Min, Max, IsBoolean, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCampaignDto {
  @ApiProperty({ example: 'Summer Home Decor 2025' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'modern farmhouse decor' })
  @IsString()
  primaryKeyword: string;

  @ApiProperty({ example: 'https://example.com/summer-collection' })
  @IsUrl()
  destinationUrl: string;

  @ApiPropertyOptional({ example: 'Campaign targeting summer home decor trends' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 30, minimum: 1, maximum: 500 })
  @IsInt()
  @Min(1)
  @Max(500)
  pinCountRequested: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  pinterestAccountId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  driveFolderId?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  autopilotEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Autopilot configuration JSON' })
  @IsOptional()
  @IsObject()
  autopilotConfig?: Record<string, any>;
}
