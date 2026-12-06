import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { PublishingService } from './publishing.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  ConnectPinterestDto,
  SchedulePinDto,
  BulkScheduleDto,
  UpdateScheduleDto,
} from './dto/publishing.dto';

@ApiTags('Publishing')
@Controller('publishing')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PublishingController {
  constructor(private publishingService: PublishingService) {}

  // ─── Pinterest OAuth ───

  @Get('pinterest/oauth-url')
  @ApiOperation({ summary: 'Get Pinterest OAuth URL' })
  getOAuthUrl(@Query('redirectUri') redirectUri: string) {
    return this.publishingService.getOAuthUrl(redirectUri);
  }

  @Post('pinterest/connect')
  @ApiOperation({ summary: 'Connect Pinterest account via OAuth' })
  async connectAccount(@Req() req: any, @Body() dto: ConnectPinterestDto) {
    return this.publishingService.connectAccount(req.user.workspaceId, dto);
  }

  // ─── Account Management ───

  @Get('accounts')
  @ApiOperation({ summary: 'List connected Pinterest accounts' })
  async getAccounts(@Req() req: any) {
    return this.publishingService.getAccounts(req.user.workspaceId);
  }

  @Post('accounts/:accountId/disconnect')
  @ApiOperation({ summary: 'Disconnect Pinterest account' })
  async disconnectAccount(
    @Req() req: any,
    @Param('accountId', ParseIntPipe) accountId: number,
  ) {
    return this.publishingService.disconnectAccount(req.user.workspaceId, accountId);
  }

  @Post('accounts/:accountId/reconnect')
  @ApiOperation({ summary: 'Reconnect Pinterest account' })
  async reconnectAccount(
    @Req() req: any,
    @Param('accountId', ParseIntPipe) accountId: number,
  ) {
    return this.publishingService.reconnectAccount(req.user.workspaceId, accountId);
  }

  // ─── Board Sync ───

  @Post('accounts/:accountId/sync-boards')
  @ApiOperation({ summary: 'Sync boards from Pinterest' })
  async syncBoards(
    @Req() req: any,
    @Param('accountId', ParseIntPipe) accountId: number,
  ) {
    return this.publishingService.syncBoards(req.user.workspaceId, accountId);
  }

  @Get('boards')
  @ApiOperation({ summary: 'List Pinterest boards' })
  @ApiQuery({ name: 'accountId', required: false })
  async getBoards(
    @Req() req: any,
    @Query('accountId') accountId?: string,
  ) {
    return this.publishingService.getBoards(
      req.user.workspaceId,
      accountId ? parseInt(accountId, 10) : undefined,
    );
  }

  @Patch('boards/:boardId/toggle-target')
  @ApiOperation({ summary: 'Toggle board as publishing target' })
  async togglePublishingTarget(
    @Req() req: any,
    @Param('boardId', ParseIntPipe) boardId: number,
  ) {
    return this.publishingService.togglePublishingTarget(req.user.workspaceId, boardId);
  }

  // ─── Publishing Queue ───

  @Post('schedule')
  @ApiOperation({ summary: 'Schedule a pin for publishing' })
  async schedulePin(@Req() req: any, @Body() dto: SchedulePinDto) {
    return this.publishingService.schedulePin(req.user.workspaceId, dto);
  }

  @Post('schedule/bulk')
  @ApiOperation({ summary: 'Bulk schedule pins with intervals' })
  async bulkSchedule(@Req() req: any, @Body() dto: BulkScheduleDto) {
    return this.publishingService.bulkSchedule(req.user.workspaceId, dto);
  }

  @Get('queue')
  @ApiOperation({ summary: 'Get publishing queue' })
  @ApiQuery({ name: 'status', required: false, enum: ['queued', 'scheduled', 'publishing', 'published', 'failed', 'cancelled'] })
  async getQueue(@Req() req: any, @Query('status') status?: string) {
    return this.publishingService.getQueue(req.user.workspaceId, status);
  }

  @Post('queue/:queueItemId/cancel')
  @ApiOperation({ summary: 'Cancel a queued item' })
  async cancelQueueItem(
    @Req() req: any,
    @Param('queueItemId', ParseIntPipe) queueItemId: number,
  ) {
    return this.publishingService.cancelQueueItem(req.user.workspaceId, queueItemId);
  }

  @Post('queue/:queueItemId/retry')
  @ApiOperation({ summary: 'Retry a failed queue item' })
  async retryQueueItem(
    @Req() req: any,
    @Param('queueItemId', ParseIntPipe) queueItemId: number,
  ) {
    return this.publishingService.retryQueueItem(req.user.workspaceId, queueItemId);
  }

  @Get('queue/:queueItemId/logs')
  @ApiOperation({ summary: 'Get publishing logs for queue item' })
  async getQueueLogs(
    @Req() req: any,
    @Param('queueItemId', ParseIntPipe) queueItemId: number,
  ) {
    return this.publishingService.getQueueLogs(req.user.workspaceId, queueItemId);
  }

  // ─── Schedule Config ───

  @Get('accounts/:accountId/schedule')
  @ApiOperation({ summary: 'Get publishing schedule config' })
  async getScheduleConfig(
    @Req() req: any,
    @Param('accountId', ParseIntPipe) accountId: number,
  ) {
    return this.publishingService.getScheduleConfig(req.user.workspaceId, accountId);
  }

  @Put('accounts/:accountId/schedule')
  @ApiOperation({ summary: 'Update publishing schedule config' })
  async updateScheduleConfig(
    @Req() req: any,
    @Param('accountId', ParseIntPipe) accountId: number,
    @Body() dto: UpdateScheduleDto,
  ) {
    return this.publishingService.updateScheduleConfig(req.user.workspaceId, accountId, dto);
  }

  // ─── Stats & Calendar ───

  @Get('stats')
  @ApiOperation({ summary: 'Get publishing stats' })
  async getStats(@Req() req: any) {
    return this.publishingService.getPublishingStats(req.user.workspaceId);
  }

  @Get('calendar')
  @ApiOperation({ summary: 'Get calendar items for date range' })
  @ApiQuery({ name: 'startDate', required: true })
  @ApiQuery({ name: 'endDate', required: true })
  async getCalendarItems(
    @Req() req: any,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.publishingService.getCalendarItems(req.user.workspaceId, startDate, endDate);
  }
}
