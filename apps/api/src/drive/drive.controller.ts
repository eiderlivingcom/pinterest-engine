import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { DriveService } from './drive.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ConnectDriveDto } from './dto/connect-drive.dto';
import { CreateFolderDto, LinkFolderDto } from './dto/create-folder.dto';
import { UploadImageDto, BatchUploadDto } from './dto/upload-image.dto';

@ApiTags('Google Drive')
@Controller('drive')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DriveController {
  constructor(private driveService: DriveService) {}

  @Get('oauth-url')
  @ApiOperation({ summary: 'Get Google OAuth URL' })
  @ApiQuery({ name: 'redirectUri', required: true })
  getOAuthUrl(@Query('redirectUri') redirectUri: string) {
    return { url: this.driveService.getOAuthUrl(redirectUri) };
  }

  @Post('connect')
  @ApiOperation({ summary: 'Connect Google Drive with authorization code' })
  async connect(@Req() req: any, @Body() dto: ConnectDriveDto) {
    return this.driveService.connect(req.user.workspaceId, dto);
  }

  @Get('connections')
  @ApiOperation({ summary: 'List Drive connections for workspace' })
  async getConnections(@Req() req: any) {
    return this.driveService.getConnections(req.user.workspaceId);
  }

  @Post('connections/:connectionId/disconnect')
  @ApiOperation({ summary: 'Disconnect a Google Drive account' })
  async disconnect(
    @Req() req: any,
    @Param('connectionId', ParseIntPipe) connectionId: number,
  ) {
    return this.driveService.disconnect(req.user.workspaceId, connectionId);
  }

  @Post('connections/:connectionId/reconnect')
  @ApiOperation({ summary: 'Reconnect and refresh tokens' })
  async reconnect(
    @Req() req: any,
    @Param('connectionId', ParseIntPipe) connectionId: number,
  ) {
    return this.driveService.reconnect(req.user.workspaceId, connectionId);
  }

  @Post('connections/:connectionId/folders')
  @ApiOperation({ summary: 'Create a new folder in Drive' })
  async createFolder(
    @Req() req: any,
    @Param('connectionId', ParseIntPipe) connectionId: number,
    @Body() dto: CreateFolderDto,
  ) {
    return this.driveService.createFolder(req.user.workspaceId, connectionId, dto);
  }

  @Post('connections/:connectionId/folders/link')
  @ApiOperation({ summary: 'Link an existing Drive folder' })
  async linkFolder(
    @Req() req: any,
    @Param('connectionId', ParseIntPipe) connectionId: number,
    @Body() dto: LinkFolderDto,
  ) {
    return this.driveService.linkFolder(req.user.workspaceId, connectionId, dto);
  }

  @Get('connections/:connectionId/folders')
  @ApiOperation({ summary: 'List linked folders' })
  @ApiQuery({ name: 'campaignId', required: false })
  async getFolders(
    @Req() req: any,
    @Param('connectionId', ParseIntPipe) connectionId: number,
    @Query('campaignId') campaignId?: string,
  ) {
    return this.driveService.getFolders(
      req.user.workspaceId,
      connectionId,
      campaignId ? Number(campaignId) : undefined,
    );
  }

  @Delete('connections/:connectionId/folders/:folderId')
  @ApiOperation({ summary: 'Unlink a folder' })
  async removeFolder(
    @Req() req: any,
    @Param('connectionId', ParseIntPipe) connectionId: number,
    @Param('folderId', ParseIntPipe) folderId: number,
  ) {
    return this.driveService.removeFolder(req.user.workspaceId, connectionId, folderId);
  }

  @Get('connections/:connectionId/browse')
  @ApiOperation({ summary: 'Browse Drive folder contents' })
  @ApiQuery({ name: 'folderId', required: false })
  async browseDriveFolder(
    @Req() req: any,
    @Param('connectionId', ParseIntPipe) connectionId: number,
    @Query('folderId') folderId?: string,
  ) {
    return this.driveService.browseDriveFolder(req.user.workspaceId, connectionId, folderId);
  }

  @Post('upload')
  @ApiOperation({ summary: 'Upload a single image to Drive' })
  async uploadImage(@Req() req: any, @Body() dto: UploadImageDto) {
    return this.driveService.uploadImage(req.user.workspaceId, dto.imageId, dto.folderId);
  }

  @Post('upload/batch')
  @ApiOperation({ summary: 'Upload all pending images for a campaign' })
  async batchUpload(@Req() req: any, @Body() dto: BatchUploadDto) {
    return this.driveService.batchUpload(req.user.workspaceId, dto.campaignId, dto.folderId);
  }

  @Get('campaigns/:campaignId/status')
  @ApiOperation({ summary: 'Get Drive upload status for campaign images' })
  async getImageDriveStatus(
    @Req() req: any,
    @Param('campaignId', ParseIntPipe) campaignId: number,
  ) {
    return this.driveService.getImageDriveStatus(req.user.workspaceId, campaignId);
  }

  @Get('files/:driveFileId/download')
  @ApiOperation({ summary: 'Download a file from Drive' })
  async downloadFile(
    @Req() req: any,
    @Param('driveFileId') driveFileId: string,
  ) {
    const result = await this.driveService.downloadFile(req.user.workspaceId, driveFileId);
    return {
      fileName: result.fileName,
      mimeType: result.mimeType,
      size: result.size,
      base64: result.buffer.toString('base64'),
    };
  }
}
