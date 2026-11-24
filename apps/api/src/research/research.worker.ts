import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { ResearchOrchestrator } from './research.orchestrator';

@Processor('research')
export class ResearchWorker extends WorkerHost {
  private readonly logger = new Logger(ResearchWorker.name);

  constructor(private readonly orchestrator: ResearchOrchestrator) {
    super();
  }

  async process(job: Job<{ campaignId: number; runType?: string }>): Promise<number> {
    this.logger.log(`Processing research job ${job.id} for campaign ${job.data.campaignId}`);

    try {
      const runId = await this.orchestrator.executeRun(
        job.data.campaignId,
        job.data.runType || 'full',
      );

      this.logger.log(`Research job ${job.id} completed, run ID: ${runId}`);
      return runId;
    } catch (err) {
      this.logger.error(`Research job ${job.id} failed: ${err}`);
      throw err;
    }
  }
}
