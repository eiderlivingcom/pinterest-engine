import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { WorkspaceService } from './workspace.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';

@ApiTags('Workspaces')
@Controller('workspaces')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class WorkspaceController {
  constructor(private workspaceService: WorkspaceService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new workspace' })
  async create(@Req() req: any, @Body() dto: CreateWorkspaceDto) {
    return this.workspaceService.create(req.user.sub, dto.name);
  }

  @Get()
  @ApiOperation({ summary: 'List workspaces for current user' })
  async findAll(@Req() req: any) {
    return this.workspaceService.findAllForUser(req.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get workspace details' })
  async findOne(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.workspaceService.findOne(id, req.user.sub);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update workspace' })
  async update(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateWorkspaceDto,
  ) {
    return this.workspaceService.update(id, req.user.sub, dto.name);
  }

  @Get(':id/members')
  @ApiOperation({ summary: 'List workspace members' })
  async getMembers(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.workspaceService.getMembers(id, req.user.sub);
  }
}
