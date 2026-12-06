import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsNumber, IsIn } from 'class-validator';

export class CreateFolderDto {
  @ApiProperty({ description: 'Folder name' })
  @IsString()
  @IsNotEmpty()
  folderName: string;

  @ApiPropertyOptional({ description: 'Parent Drive folder ID (root if omitted)' })
  @IsString()
  @IsOptional()
  parentFolderId?: string;

  @ApiPropertyOptional({ description: 'Campaign to link this folder to' })
  @IsNumber()
  @IsOptional()
  campaignId?: number;

  @ApiProperty({ description: 'Folder purpose', enum: ['campaign_images', 'reference_images', 'general'] })
  @IsIn(['campaign_images', 'reference_images', 'general'])
  purpose: string;
}

export class LinkFolderDto {
  @ApiProperty({ description: 'Existing Drive folder ID' })
  @IsString()
  @IsNotEmpty()
  driveFolderId: string;

  @ApiProperty({ description: 'Folder name for display' })
  @IsString()
  @IsNotEmpty()
  folderName: string;

  @ApiPropertyOptional({ description: 'Folder path for breadcrumbs' })
  @IsString()
  @IsOptional()
  folderPath?: string;

  @ApiPropertyOptional({ description: 'Campaign to link this folder to' })
  @IsNumber()
  @IsOptional()
  campaignId?: number;

  @ApiProperty({ description: 'Folder purpose', enum: ['campaign_images', 'reference_images', 'general'] })
  @IsIn(['campaign_images', 'reference_images', 'general'])
  purpose: string;
}
