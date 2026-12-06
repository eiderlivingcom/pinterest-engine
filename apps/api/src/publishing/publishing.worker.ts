import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PublishingService } from './publishing.service';

@Processor('publishing', {
  concurrency: 2,
  limiter: { max: 10, duration: 60000 },
})
export class PublishingWorker extends WorkerHost {
  private readonly logger = new Logger(PublishingWorker.name);

  constructor(private publishingService: PublishingService) {
    super();
  }

  async process(job: Job) {
    this.logger.log(`Processing publishing job ${job.id}: ${job.name}`);

    switch (job.name) {
      case 'publish-pin':
        await this.publishingService.processPublishingJob(job.data.queueItemId);
        break;

      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
    }
  }
}
