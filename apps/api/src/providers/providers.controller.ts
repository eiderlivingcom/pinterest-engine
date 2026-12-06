import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ProvidersService } from './providers.service';
import { UpsertProviderDto } from './dto/provider.dto';

@ApiTags('Providers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('providers')
export class ProvidersController {
  constructor(private readonly providersService: ProvidersService) {}

  @Get()
  @ApiOperation({ summary: 'List AI provider settings' })
  getProviders(@Req() req: any) {
    return this.providersService.getProviders(req.user.workspaceId);
  }

  @Post()
  @ApiOperation({ summary: 'Add or update an AI provider' })
  upsertProvider(@Body() dto: UpsertProviderDto, @Req() req: any) {
    return this.providersService.upsertProvider(req.user.workspaceId, dto);
  }

  @Patch(':id/toggle')
  @ApiOperation({ summary: 'Toggle provider active state' })
  toggleProvider(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.providersService.toggleProvider(req.user.workspaceId, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove an AI provider' })
  deleteProvider(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.providersService.deleteProvider(req.user.workspaceId, id);
  }
}
