import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { GenerationService } from './generation.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { StartGenerationDto } from './dto/start-generation.dto';

@ApiTags('Generation')
@Controller('generation')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class GenerationController {
  constructor(private generationService: GenerationService) {}

  @Post('start')
  @ApiOperation({ summary: 'Start batch image generation' })
  async startBatch(@Req() req: any, @Body() dto: StartGenerationDto) {
    return this.generationService.startBatch(req.user.workspaceId, dto);
  }

  @Get('campaigns/:campaignId/jobs')
  @ApiOperation({ summary: 'List generation jobs for campaign' })
  @ApiQuery({ name: 'status', required: false, enum: ['queued', 'processing', 'completed', 'failed', 'cancelled'] })
  async getJobs(
    @Req() req: any,
    @Param('campaignId', ParseIntPipe) campaignId: number,
    @Query('status') status?: string,
  ) {
    return this.generationService.getJobs(req.user.workspaceId, campaignId, status);
  }

  @Get('campaigns/:campaignId/stats')
  @ApiOperation({ summary: 'Get generation stats for campaign' })
  async getStats(
    @Req() req: any,
    @Param('campaignId', ParseIntPipe) campaignId: number,
  ) {
    return this.generationService.getStats(req.user.workspaceId, campaignId);
  }

  @Get('jobs/:jobId')
  @ApiOperation({ summary: 'Get generation job detail' })
  async getJobDetail(
    @Req() req: any,
    @Param('jobId', ParseIntPipe) jobId: number,
  ) {
    return this.generationService.getJobDetail(req.user.workspaceId, jobId);
  }

  @Post('jobs/:jobId/regenerate')
  @ApiOperation({ summary: 'Regenerate a failed or completed job' })
  async regenerate(
    @Req() req: any,
    @Param('jobId', ParseIntPipe) jobId: number,
  ) {
    return this.generationService.regenerate(req.user.workspaceId, jobId);
  }

  @Post('jobs/:jobId/cancel')
  @ApiOperation({ summary: 'Cancel a queued job' })
  async cancel(
    @Req() req: any,
    @Param('jobId', ParseIntPipe) jobId: number,
  ) {
    return this.generationService.cancelJob(req.user.workspaceId, jobId);
  }
}
