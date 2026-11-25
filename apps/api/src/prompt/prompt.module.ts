import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PromptService } from './prompt.service';
import { PromptController, CampaignPromptController } from './prompt.controller';

@Module({
  imports: [PrismaModule],
  controllers: [PromptController, CampaignPromptController],
  providers: [PromptService],
  exports: [PromptService],
})
export class PromptModule {}
