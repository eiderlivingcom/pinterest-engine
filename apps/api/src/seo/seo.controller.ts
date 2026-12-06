import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { SeoService } from './seo.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { GenerateSeoDto, UpdatePinSeoDto } from './dto/generate-seo.dto';

@ApiTags('SEO')
@Controller('seo')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SeoController {
  constructor(private seoService: SeoService) {}

  @Post('generate')
  @ApiOperation({ summary: 'Start batch SEO generation for campaign images' })
  async startBatch(@Req() req: any, @Body() dto: GenerateSeoDto) {
    return this.seoService.startBatchGeneration(req.user.workspaceId, dto);
  }

  @Get('campaigns/:campaignId/pins')
  @ApiOperation({ summary: 'List pins with SEO content for campaign' })
  @ApiQuery({ name: 'status', required: false, enum: ['pending', 'approved', 'rejected'] })
  async getPins(
    @Req() req: any,
    @Param('campaignId', ParseIntPipe) campaignId: number,
    @Query('status') status?: string,
  ) {
    return this.seoService.getPins(req.user.workspaceId, campaignId, status);
  }

  @Get('campaigns/:campaignId/stats')
  @ApiOperation({ summary: 'Get SEO stats for campaign' })
  async getStats(
    @Req() req: any,
    @Param('campaignId', ParseIntPipe) campaignId: number,
  ) {
    return this.seoService.getStats(req.user.workspaceId, campaignId);
  }

  @Get('campaigns/:campaignId/validate')
  @ApiOperation({ summary: 'Validate SEO content for campaign' })
  async validate(
    @Req() req: any,
    @Param('campaignId', ParseIntPipe) campaignId: number,
  ) {
    return this.seoService.validate(req.user.workspaceId, campaignId);
  }

  @Get('pins/:pinId')
  @ApiOperation({ summary: 'Get pin detail' })
  async getPin(
    @Req() req: any,
    @Param('pinId', ParseIntPipe) pinId: number,
  ) {
    return this.seoService.getPin(req.user.workspaceId, pinId);
  }

  @Put('pins/:pinId')
  @ApiOperation({ summary: 'Update pin SEO content (inline edit)' })
  async updatePin(
    @Req() req: any,
    @Param('pinId', ParseIntPipe) pinId: number,
    @Body() dto: UpdatePinSeoDto,
  ) {
    return this.seoService.updatePin(req.user.workspaceId, pinId, dto);
  }
}
