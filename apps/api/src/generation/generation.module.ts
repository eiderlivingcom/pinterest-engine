import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from '../prisma/prisma.module';
import { AiProviderModule } from '../ai-provider/ai-provider.module';
import { GenerationService } from './generation.service';
import { GenerationController } from './generation.controller';
import { GenerationWorker } from './generation.worker';

@Module({
  imports: [
    PrismaModule,
    AiProviderModule,
    BullModule.registerQueue({ name: 'generation' }),
  ],
  controllers: [GenerationController],
  providers: [GenerationService, GenerationWorker],
  exports: [GenerationService],
})
export class GenerationModule {}
