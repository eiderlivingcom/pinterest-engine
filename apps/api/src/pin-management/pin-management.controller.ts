import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { PinManagementService } from './pin-management.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  ApproveRejectDto,
  BulkApprovalDto,
  BulkBoardAssignDto,
  BulkScheduleDto,
  RegenerateSeoDto,
} from './dto/pin-management.dto';

@ApiTags('Pin Management')
@Controller('pins')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PinManagementController {
  constructor(private pinManagementService: PinManagementService) {}

  @Get('campaigns/:campaignId/gallery')
  @ApiOperation({ summary: 'Get pin gallery for campaign with filtering and sorting' })
  @ApiQuery({ name: 'status', required: false, enum: ['pending', 'approved', 'rejected'] })
  @ApiQuery({ name: 'boardId', required: false })
  @ApiQuery({ name: 'keyword', required: false })
  @ApiQuery({ name: 'sort', required: false, enum: ['createdAt', 'title', 'approvalStatus', 'updatedAt'] })
  @ApiQuery({ name: 'order', required: false, enum: ['asc', 'desc'] })
  async getGallery(
    @Req() req: any,
    @Param('campaignId', ParseIntPipe) campaignId: number,
    @Query('status') status?: string,
    @Query('boardId') boardId?: string,
    @Query('keyword') keyword?: string,
    @Query('sort') sort?: string,
    @Query('order') order?: string,
  ) {
    return this.pinManagementService.getPinGallery(
      req.user.workspaceId,
      campaignId,
      {
        status,
        boardId: boardId ? parseInt(boardId, 10) : undefined,
        keyword,
        sort,
        order,
      },
    );
  }

  @Get('campaigns/:campaignId/dashboard')
  @ApiOperation({ summary: 'Get pin dashboard stats for campaign' })
  async getDashboardStats(
    @Req() req: any,
    @Param('campaignId', ParseIntPipe) campaignId: number,
  ) {
    return this.pinManagementService.getDashboardStats(req.user.workspaceId, campaignId);
  }

  @Get('boards')
  @ApiOperation({ summary: 'List all boards for workspace' })
  async getBoards(@Req() req: any) {
    return this.pinManagementService.getBoards(req.user.workspaceId);
  }

  @Patch(':pinId/approve')
  @ApiOperation({ summary: 'Approve or reject a single pin' })
  async approveReject(
    @Req() req: any,
    @Param('pinId', ParseIntPipe) pinId: number,
    @Body() dto: ApproveRejectDto,
  ) {
    return this.pinManagementService.approveReject(req.user.workspaceId, pinId, dto.action);
  }

  @Post('bulk/approve')
  @ApiOperation({ summary: 'Bulk approve or reject pins' })
  async bulkApproval(@Req() req: any, @Body() dto: BulkApprovalDto) {
    return this.pinManagementService.bulkApproval(req.user.workspaceId, dto);
  }

  @Post('bulk/assign-board')
  @ApiOperation({ summary: 'Bulk assign board to pins' })
  async bulkBoardAssign(@Req() req: any, @Body() dto: BulkBoardAssignDto) {
    return this.pinManagementService.bulkBoardAssign(req.user.workspaceId, dto);
  }

  @Post('bulk/schedule')
  @ApiOperation({ summary: 'Bulk schedule pins for publishing' })
  async bulkSchedule(@Req() req: any, @Body() dto: BulkScheduleDto) {
    return this.pinManagementService.bulkSchedule(req.user.workspaceId, dto);
  }

  @Post(':pinId/regenerate')
  @ApiOperation({ summary: 'Regenerate SEO content for a pin' })
  async regenerateSeo(
    @Req() req: any,
    @Param('pinId', ParseIntPipe) pinId: number,
    @Body() dto: RegenerateSeoDto,
  ) {
    return this.pinManagementService.regenerateSeo(
      req.user.workspaceId,
      pinId,
      dto.providerOverride,
    );
  }
}
