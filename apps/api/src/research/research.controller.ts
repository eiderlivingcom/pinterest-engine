import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ResearchService } from './research.service';
import { StartResearchDto } from './dto/start-research.dto';

@ApiTags('Research')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('campaigns/:campaignId/research')
export class ResearchController {
  constructor(private readonly researchService: ResearchService) {}

  @Post()
  @ApiOperation({ summary: 'Start a research run for a campaign' })
  start(
    @Param('campaignId', ParseIntPipe) campaignId: number,
    @Body() dto: StartResearchDto,
    @Req() req: any,
  ) {
    return this.researchService.startResearch(campaignId, req.user.workspaceId, dto.runType);
  }

  @Get('runs')
  @ApiOperation({ summary: 'List research runs for a campaign' })
  getRuns(
    @Param('campaignId', ParseIntPipe) campaignId: number,
    @Req() req: any,
  ) {
    return this.researchService.getRuns(campaignId, req.user.workspaceId);
  }

  @Get('runs/:runId')
  @ApiOperation({ summary: 'Get research run details with tasks' })
  getRunDetail(
    @Param('runId', ParseIntPipe) runId: number,
    @Req() req: any,
  ) {
    return this.researchService.getRunDetail(runId, req.user.workspaceId);
  }

  @Get('keywords')
  @ApiOperation({ summary: 'Get keywords for a campaign' })
  @ApiQuery({ name: 'qualified', required: false, type: Boolean })
  getKeywords(
    @Param('campaignId', ParseIntPipe) campaignId: number,
    @Query('qualified') qualified: string | undefined,
    @Req() req: any,
  ) {
    const isQualified = qualified === 'true' ? true : qualified === 'false' ? false : undefined;
    return this.researchService.getKeywords(campaignId, req.user.workspaceId, isQualified);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get keyword stats for a campaign' })
  getStats(
    @Param('campaignId', ParseIntPipe) campaignId: number,
    @Req() req: any,
  ) {
    return this.researchService.getKeywordStats(campaignId, req.user.workspaceId);
  }
}
