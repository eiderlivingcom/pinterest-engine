import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SheetsService } from './sheets.service';
import {
  ConnectSheetDto,
  ExportCampaignDto,
  ImportKeywordsDto,
  UpdateSyncDirectionDto,
} from './dto/sheets.dto';

@ApiTags('Sheets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sheets')
export class SheetsController {
  constructor(private readonly sheetsService: SheetsService) {}

  @Get('connections')
  @ApiOperation({ summary: 'List Google Sheets connections' })
  getConnections(@Req() req: any) {
    return this.sheetsService.getConnections(req.user.workspaceId);
  }

  @Post('connect')
  @ApiOperation({ summary: 'Connect a Google Sheet' })
  connectSheet(@Body() dto: ConnectSheetDto, @Req() req: any) {
    return this.sheetsService.connectSheet(req.user.workspaceId, dto);
  }

  @Delete('connections/:id')
  @ApiOperation({ summary: 'Disconnect a Google Sheet' })
  disconnectSheet(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
  ) {
    return this.sheetsService.disconnectSheet(req.user.workspaceId, id);
  }

  @Patch('connections/:id/direction')
  @ApiOperation({ summary: 'Update sync direction' })
  updateSyncDirection(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSyncDirectionDto,
    @Req() req: any,
  ) {
    return this.sheetsService.updateSyncDirection(
      req.user.workspaceId,
      id,
      dto.direction,
    );
  }

  @Patch('connections/:id/toggle')
  @ApiOperation({ summary: 'Toggle connection active state' })
  toggleActive(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
  ) {
    return this.sheetsService.toggleActive(req.user.workspaceId, id);
  }

  @Post('export')
  @ApiOperation({ summary: 'Export campaign data to sheets format' })
  exportCampaign(@Body() dto: ExportCampaignDto, @Req() req: any) {
    return this.sheetsService.exportCampaign(req.user.workspaceId, dto);
  }

  @Post('import')
  @ApiOperation({ summary: 'Import keywords from a Google Sheet' })
  importKeywords(@Body() dto: ImportKeywordsDto, @Req() req: any) {
    return this.sheetsService.importKeywords(req.user.workspaceId, dto);
  }

  @Get('connections/:id/logs')
  @ApiOperation({ summary: 'Get sync logs for a connection' })
  getSyncLogs(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
  ) {
    return this.sheetsService.getSyncLogs(req.user.workspaceId, id);
  }
}
