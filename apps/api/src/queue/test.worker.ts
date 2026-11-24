import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';

@Processor('test')
export class TestWorker extends WorkerHost {
  private readonly logger = new Logger(TestWorker.name);

  async process(job: Job<{ message: string }>) {
    this.logger.log(`Processing test job ${job.id}: ${job.data.message}`);
    return { processed: true, timestamp: new Date().toISOString() };
  }
}
