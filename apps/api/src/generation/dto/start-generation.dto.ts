import { IsNumber, IsOptional, IsArray, IsIn } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StartGenerationDto {
  @ApiProperty()
  @IsNumber()
  campaignId: number;

  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  promptIds?: number[];

  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  keywordIds?: number[];

  @ApiPropertyOptional({ enum: ['gemini', 'openai'] })
  @IsOptional()
  @IsIn(['gemini', 'openai'])
  providerOverride?: string;
}
