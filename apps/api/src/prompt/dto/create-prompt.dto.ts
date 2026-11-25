import {
  IsString,
  IsOptional,
  IsIn,
  IsBoolean,
  MaxLength,
  IsNotEmpty,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePromptDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  promptText: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @ApiProperty({ enum: ['gemini', 'openai'] })
  @IsIn(['gemini', 'openai'])
  aiProvider: string;

  @ApiProperty()
  @IsString()
  @MaxLength(100)
  model: string;

  @ApiPropertyOptional({ default: '2:3' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  aspectRatio?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  quality?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  negativePrompt?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
