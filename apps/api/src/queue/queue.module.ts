import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TestWorker } from './test.worker';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'test' }),
  ],
  providers: [TestWorker],
})
export class QueueModule {}
