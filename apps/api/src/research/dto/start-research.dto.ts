import { IsOptional, IsString, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class StartResearchDto {
  @ApiPropertyOptional({ enum: ['full', 'quick', 'refresh'] })
  @IsOptional()
  @IsString()
  @IsIn(['full', 'quick', 'refresh'])
  runType?: string;
}
