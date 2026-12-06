import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, IsIn } from 'class-validator';

export class GenerateSeoDto {
  @ApiProperty({ description: 'Campaign ID' })
  @IsNumber()
  campaignId: number;

  @ApiPropertyOptional({ description: 'AI provider override', enum: ['gemini', 'openai'] })
  @IsString()
  @IsOptional()
  @IsIn(['gemini', 'openai'])
  providerOverride?: string;
}

export class UpdatePinSeoDto {
  @ApiPropertyOptional({ description: 'Pin title (max 100 chars)' })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({ description: 'Pin description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Alt text (max 500 chars)' })
  @IsString()
  @IsOptional()
  altText?: string;

  @ApiPropertyOptional({ description: 'Destination URL' })
  @IsString()
  @IsOptional()
  destinationUrl?: string;

  @ApiPropertyOptional({ description: 'Secondary keyword' })
  @IsString()
  @IsOptional()
  secondaryKeyword?: string;

  @ApiPropertyOptional({ description: 'Board ID to assign' })
  @IsNumber()
  @IsOptional()
  boardId?: number;
}
