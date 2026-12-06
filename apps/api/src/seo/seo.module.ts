import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from '../prisma/prisma.module';
import { AiProviderModule } from '../ai-provider/ai-provider.module';
import { SeoService } from './seo.service';
import { SeoController } from './seo.controller';
import { SeoWorker } from './seo.worker';

@Module({
  imports: [
    PrismaModule,
    AiProviderModule,
    BullModule.registerQueue({ name: 'seo' }),
  ],
  controllers: [SeoController],
  providers: [SeoService, SeoWorker],
  exports: [SeoService],
})
export class SeoModule {}
