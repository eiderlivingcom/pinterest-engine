import {
  Controller,
  Get,
  Post,
  Put,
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
import { PromptService } from './prompt.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreatePromptDto } from './dto/create-prompt.dto';
import { UpdatePromptDto } from './dto/update-prompt.dto';
import { AssignPromptsDto } from './dto/assign-prompts.dto';

@ApiTags('Prompts')
@Controller('prompts')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PromptController {
  constructor(private promptService: PromptService) {}

  @Post()
  @ApiOperation({ summary: 'Create a prompt template' })
  async create(@Req() req: any, @Body() dto: CreatePromptDto) {
    return this.promptService.create(req.user.workspaceId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List prompt templates' })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'activeOnly', required: false, type: Boolean })
  async findAll(
    @Req() req: any,
    @Query('category') category?: string,
    @Query('activeOnly') activeOnly?: string,
  ) {
    return this.promptService.findAll(
      req.user.workspaceId,
      category,
      activeOnly === 'true',
    );
  }

  @Get('categories')
  @ApiOperation({ summary: 'List prompt categories' })
  async getCategories(@Req() req: any) {
    return this.promptService.getCategories(req.user.workspaceId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get prompt template details' })
  async findOne(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.promptService.findOne(req.user.workspaceId, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update prompt template (bumps version)' })
  async update(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePromptDto,
  ) {
    return this.promptService.update(req.user.workspaceId, id, dto);
  }

  @Post(':id/duplicate')
  @ApiOperation({ summary: 'Duplicate a prompt template' })
  async duplicate(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.promptService.duplicate(req.user.workspaceId, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a prompt template' })
  async remove(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    await this.promptService.remove(req.user.workspaceId, id);
  }

  @Post(':id/references')
  @ApiOperation({ summary: 'Add a reference image to prompt' })
  async addReference(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { fileName: string; mimeType: string; fileSize: number; width?: number; height?: number },
  ) {
    return this.promptService.addReference(req.user.workspaceId, id, body);
  }

  @Get(':id/references')
  @ApiOperation({ summary: 'List reference images for prompt' })
  async getReferences(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.promptService.getReferences(req.user.workspaceId, id);
  }

  @Delete(':id/references/:refId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a reference image' })
  async removeReference(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Param('refId', ParseIntPipe) refId: number,
  ) {
    await this.promptService.removeReference(req.user.workspaceId, id, refId);
  }
}

@ApiTags('Campaign Prompts')
@Controller('campaigns/:campaignId/prompts')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CampaignPromptController {
  constructor(private promptService: PromptService) {}

  @Get()
  @ApiOperation({ summary: 'List prompts assigned to campaign' })
  async getCampaignPrompts(
    @Req() req: any,
    @Param('campaignId', ParseIntPipe) campaignId: number,
  ) {
    return this.promptService.getCampaignPrompts(req.user.workspaceId, campaignId);
  }

  @Post()
  @ApiOperation({ summary: 'Assign prompts to campaign' })
  async assignPrompts(
    @Req() req: any,
    @Param('campaignId', ParseIntPipe) campaignId: number,
    @Body() dto: AssignPromptsDto,
  ) {
    return this.promptService.assignToCampaign(req.user.workspaceId, campaignId, dto.promptIds);
  }

  @Delete(':promptId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Unassign prompt from campaign' })
  async unassignPrompt(
    @Req() req: any,
    @Param('campaignId', ParseIntPipe) campaignId: number,
    @Param('promptId', ParseIntPipe) promptId: number,
  ) {
    await this.promptService.unassignFromCampaign(req.user.workspaceId, campaignId, promptId);
  }
}
