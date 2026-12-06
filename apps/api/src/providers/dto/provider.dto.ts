import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsIn } from 'class-validator';

export class UpsertProviderDto {
  @ApiProperty({ enum: ['gemini', 'openai'] })
  @IsString()
  @IsIn(['gemini', 'openai'])
  provider: string;

  @ApiProperty()
  @IsString()
  apiKey: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  defaultModel?: string;
}
