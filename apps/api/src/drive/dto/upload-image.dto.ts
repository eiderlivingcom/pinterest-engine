import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';

export class UploadImageDto {
  @ApiProperty({ description: 'Generated image ID to upload' })
  @IsNumber()
  imageId: number;

  @ApiPropertyOptional({ description: 'Target Drive folder ID (uses campaign default if omitted)' })
  @IsString()
  @IsOptional()
  folderId?: string;
}

export class BatchUploadDto {
  @ApiProperty({ description: 'Campaign ID whose completed images to upload' })
  @IsNumber()
  campaignId: number;

  @ApiPropertyOptional({ description: 'Target Drive folder ID (uses campaign default if omitted)' })
  @IsString()
  @IsOptional()
  folderId?: string;
}
