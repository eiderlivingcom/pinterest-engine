import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsOptional,
  IsIn,
} from 'class-validator';

export class ConnectSheetDto {
  @ApiProperty({ description: 'Google Sheets spreadsheet ID' })
  @IsString()
  spreadsheetId: string;

  @ApiProperty({ description: 'Google Drive connection ID' })
  @IsNumber()
  connectionId: number;

  @ApiPropertyOptional({ description: 'Spreadsheet display name' })
  @IsString()
  @IsOptional()
  spreadsheetName?: string;
}

export class ExportCampaignDto {
  @ApiProperty({ description: 'Campaign ID' })
  @IsNumber()
  campaignId: number;

  @ApiProperty({
    description: 'Export type',
    enum: ['keywords', 'pins', 'analytics', 'full'],
  })
  @IsString()
  @IsIn(['keywords', 'pins', 'analytics', 'full'])
  exportType: string;

  @ApiPropertyOptional({ description: 'Target spreadsheet ID (creates new if empty)' })
  @IsString()
  @IsOptional()
  spreadsheetId?: string;
}

export class ImportKeywordsDto {
  @ApiProperty({ description: 'Campaign ID' })
  @IsNumber()
  campaignId: number;

  @ApiProperty({ description: 'Spreadsheet ID' })
  @IsString()
  spreadsheetId: string;

  @ApiPropertyOptional({ description: 'Sheet name' })
  @IsString()
  @IsOptional()
  sheetName?: string;
}

export class UpdateSyncDirectionDto {
  @ApiProperty({ description: 'Sync direction', enum: ['export', 'import', 'both'] })
  @IsString()
  @IsIn(['export', 'import', 'both'])
  direction: string;
}
