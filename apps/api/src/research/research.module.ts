import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from '../prisma/prisma.module';
import { AiProviderModule } from '../ai-provider/ai-provider.module';
import { ResearchController } from './research.controller';
import { ResearchService } from './research.service';
import { ResearchOrchestrator } from './research.orchestrator';
import { ResearchWorker } from './research.worker';
import {
  PlannerAgent,
  AutocompleteAgent,
  PinResearchAgent,
  BoardDiscoveryAgent,
  AiExpansionAgent,
  QualityMatchingAgent,
} from './agents';

@Module({
  imports: [
    PrismaModule,
    AiProviderModule,
    BullModule.registerQueue({ name: 'research' }),
  ],
  controllers: [ResearchController],
  providers: [
    ResearchService,
    ResearchOrchestrator,
    ResearchWorker,
    PlannerAgent,
    AutocompleteAgent,
    PinResearchAgent,
    BoardDiscoveryAgent,
    AiExpansionAgent,
    QualityMatchingAgent,
  ],
  exports: [ResearchService],
})
export class ResearchModule {}
