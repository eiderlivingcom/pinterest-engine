import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { SeoService } from './seo.service';

@Processor('seo', {
  concurrency: 1,
  limiter: { max: 5, duration: 60000 },
})
export class SeoWorker extends WorkerHost {
  private readonly logger = new Logger(SeoWorker.name);

  constructor(private seoService: SeoService) {
    super();
  }

  async process(job: Job<{
    workspaceId: number;
    campaignId: number;
    imageIds: number[];
    providerOverride?: string;
    destinationUrl?: string;
    primaryKeyword?: string;
  }>): Promise<any> {
    this.logger.log(
      `Processing SEO batch for campaign ${job.data.campaignId} (${job.data.imageIds.length} images)`,
    );

    const result = await this.seoService.processBatch(
      job.data.workspaceId,
      job.data.campaignId,
      job.data.imageIds,
      job.data.providerOverride,
      job.data.destinationUrl,
      job.data.primaryKeyword,
    );

    this.logger.log(
      `SEO batch complete: ${result.created} created, ${result.failed} failed`,
    );

    return result;
  }
}
