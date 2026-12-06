import {
  Controller,
  Get,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AnalyticsService } from './analytics.service';

@ApiTags('Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Dashboard overview metrics' })
  getOverview(@Req() req: any) {
    return this.analyticsService.getDashboardOverview(req.user.workspaceId);
  }

  @Get('pin-performance')
  @ApiOperation({ summary: 'Pin performance analytics' })
  @ApiQuery({ name: 'days', required: false })
  getPinPerformance(
    @Req() req: any,
    @Query('days') days?: string,
  ) {
    return this.analyticsService.getPinPerformance(
      req.user.workspaceId,
      days ? parseInt(days, 10) : 30,
    );
  }

  @Get('campaigns')
  @ApiOperation({ summary: 'Campaign statistics' })
  getCampaignStats(@Req() req: any) {
    return this.analyticsService.getCampaignStats(req.user.workspaceId);
  }

  @Get('publishing-timeline')
  @ApiOperation({ summary: 'Publishing activity timeline' })
  @ApiQuery({ name: 'days', required: false })
  getPublishingTimeline(
    @Req() req: any,
    @Query('days') days?: string,
  ) {
    return this.analyticsService.getPublishingTimeline(
      req.user.workspaceId,
      days ? parseInt(days, 10) : 30,
    );
  }

  @Get('keywords')
  @ApiOperation({ summary: 'Keyword insights and breakdown' })
  getKeywordInsights(@Req() req: any) {
    return this.analyticsService.getKeywordInsights(req.user.workspaceId);
  }

  @Get('activity')
  @ApiOperation({ summary: 'Recent publishing activity log' })
  @ApiQuery({ name: 'limit', required: false })
  getRecentActivity(
    @Req() req: any,
    @Query('limit') limit?: string,
  ) {
    return this.analyticsService.getRecentActivity(
      req.user.workspaceId,
      limit ? parseInt(limit, 10) : 50,
    );
  }
}
