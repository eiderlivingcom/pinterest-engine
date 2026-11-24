import { IsString, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

const VALID_STATUSES = ['draft', 'active', 'paused', 'completed', 'archived'] as const;

export class UpdateStatusDto {
  @ApiProperty({ enum: VALID_STATUSES, example: 'active' })
  @IsString()
  @IsIn(VALID_STATUSES)
  status: string;
}
