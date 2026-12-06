import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from '../prisma/prisma.module';
import { PublishingService } from './publishing.service';
import { PublishingController } from './publishing.controller';
import { PublishingWorker } from './publishing.worker';

@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({ name: 'publishing' }),
  ],
  controllers: [PublishingController],
  providers: [PublishingService, PublishingWorker],
  exports: [PublishingService],
})
export class PublishingModule {}
