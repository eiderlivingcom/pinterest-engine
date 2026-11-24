import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { CampaignService } from './campaign.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { UpdateStatusDto } from './dto/update-status.dto';

@ApiTags('Campaigns')
@Controller('campaigns')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CampaignController {
  constructor(private campaignService: CampaignService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new campaign' })
  async create(@Req() req: any, @Body() dto: CreateCampaignDto) {
    return this.campaignService.create(req.user.workspaceId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List campaigns' })
  @ApiQuery({ name: 'status', required: false, enum: ['draft', 'active', 'paused', 'completed', 'archived'] })
  async findAll(@Req() req: any, @Query('status') status?: string) {
    return this.campaignService.findAll(req.user.workspaceId, status);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get campaign statistics' })
  async getStats(@Req() req: any) {
    return this.campaignService.getStats(req.user.workspaceId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get campaign details' })
  async findOne(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.campaignService.findOne(req.user.workspaceId, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update campaign' })
  async update(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCampaignDto,
  ) {
    return this.campaignService.update(req.user.workspaceId, id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update campaign status' })
  async updateStatus(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.campaignService.updateStatus(req.user.workspaceId, id, dto.status);
  }

  @Post(':id/duplicate')
  @ApiOperation({ summary: 'Duplicate a campaign' })
  async duplicate(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.campaignService.duplicate(req.user.workspaceId, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a campaign' })
  async remove(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    await this.campaignService.softDelete(req.user.workspaceId, id);
  }
}
