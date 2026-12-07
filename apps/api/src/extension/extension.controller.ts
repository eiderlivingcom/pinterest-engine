import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
  HttpCode,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ExtensionService } from './extension.service';
import { RegisterDeviceDto } from './dto/register-device.dto';
import { SyncItemsDto } from './dto/sync-items.dto';

@ApiTags('Extension')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('extension')
export class ExtensionController {
  constructor(private readonly extensionService: ExtensionService) {}

  @Post('devices')
  @ApiOperation({ summary: 'Register or update an extension device' })
  registerDevice(@Body() dto: RegisterDeviceDto, @Req() req: any) {
    return this.extensionService.registerDevice(req.user.sub, dto);
  }

  @Get('devices')
  @ApiOperation({ summary: 'List user extension devices' })
  getDevices(@Req() req: any) {
    return this.extensionService.getDevices(req.user.sub);
  }

  @Delete('devices/:deviceId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove an extension device' })
  removeDevice(@Param('deviceId') deviceId: string, @Req() req: any) {
    return this.extensionService.removeDevice(req.user.sub, deviceId);
  }

  @Post('items/sync')
  @ApiOperation({ summary: 'Sync collected items from extension' })
  syncItems(@Body() dto: SyncItemsDto, @Req() req: any) {
    return this.extensionService.syncItems(req.user.sub, req.user.workspaceId, dto);
  }

  @Get('items')
  @ApiOperation({ summary: 'Get collected items' })
  @ApiQuery({ name: 'campaignId', required: false })
  getItems(
    @Req() req: any,
    @Query('campaignId') campaignId?: string,
  ) {
    return this.extensionService.getCollectedItems(
      req.user.sub,
      campaignId ? parseInt(campaignId, 10) : undefined,
    );
  }

  // ─── Publishing Queue (for Chrome Extension) ───

  @Get('publish-queue')
  @ApiOperation({ summary: 'Get extension publishing queue' })
  getPublishQueue(@Req() req: any) {
    return this.extensionService.getPublishQueue(req.user.workspaceId);
  }

  @Get('publish-queue/next')
  @ApiOperation({ summary: 'Get next item to publish via extension' })
  getNextPublishItem(@Req() req: any) {
    return this.extensionService.getNextPublishItem(req.user.workspaceId);
  }

  @Post('publish-queue/report')
  @ApiOperation({ summary: 'Report publish result from extension' })
  reportPublishResult(
    @Req() req: any,
    @Body() body: { queueItemId: number; success: boolean; pinterestPinId?: string; publishedUrl?: string; error?: string },
  ) {
    return this.extensionService.reportPublishResult(req.user.workspaceId, body);
  }
}
