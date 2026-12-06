import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { GenerationService } from './generation.service';

@Processor('generation', {
  concurrency: 3,
  limiter: { max: 10, duration: 60000 },
})
export class GenerationWorker extends WorkerHost {
  private readonly logger = new Logger(GenerationWorker.name);

  constructor(private readonly generationService: GenerationService) {
    super();
  }

  async process(job: Job<{ jobId: number }>): Promise<any> {
    this.logger.log(`Processing generation job ${job.data.jobId} (attempt ${job.attemptsMade + 1})`);

    try {
      const result = await this.generationService.processJob(job.data.jobId);
      this.logger.log(`Generation job ${job.data.jobId} completed`);
      return result;
    } catch (err) {
      this.logger.error(`Generation job ${job.data.jobId} failed: ${err}`);
      throw err;
    }
  }
}
