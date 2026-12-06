import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { AiProviderService } from '../ai-provider/ai-provider.service';
import { StartGenerationDto } from './dto/start-generation.dto';

const COST_ESTIMATES: Record<string, number> = {
  'imagen-3.0-generate-002': 0.04,
  'gemini-2.0-flash': 0.02,
  'gemini-2.0-flash-lite': 0.01,
  'gpt-image-1': 0.04,
  'dall-e-3': 0.08,
};

@Injectable()
export class GenerationService {
  private readonly logger = new Logger(GenerationService.name);

  constructor(
    private prisma: PrismaService,
    private aiProvider: AiProviderService,
    @InjectQueue('generation') private generationQueue: Queue,
  ) {}

  async startBatch(workspaceId: number, dto: StartGenerationDto) {
    const campaign = await this.prisma.campaign.findFirst({
      where: { id: BigInt(dto.campaignId), workspaceId: BigInt(workspaceId), deletedAt: null },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const prompts = await this.prisma.campaignPrompt.findMany({
      where: {
        campaignId: BigInt(dto.campaignId),
        ...(dto.promptIds?.length ? { promptId: { in: dto.promptIds.map(BigInt) } } : {}),
      },
      include: { prompt: true },
      orderBy: { sortOrder: 'asc' },
    });

    if (prompts.length === 0) {
      throw new BadRequestException('No prompts assigned to this campaign');
    }

    const keywords = await this.prisma.campaignKeyword.findMany({
      where: {
        campaignId: BigInt(dto.campaignId),
        isQualified: true,
        ...(dto.keywordIds?.length ? { id: { in: dto.keywordIds.map(BigInt) } } : {}),
      },
    });

    const jobs: any[] = [];

    for (const cp of prompts) {
      const provider = dto.providerOverride || cp.prompt.aiProvider;
      const model = cp.prompt.model;
      const costPerImage = COST_ESTIMATES[model] || 0.04;

      if (keywords.length === 0) {
        const job = await this.prisma.imageGenerationJob.create({
          data: {
            campaignId: BigInt(dto.campaignId),
            promptId: cp.promptId,
            provider,
            model,
            inputParams: {
              promptText: cp.prompt.promptText,
              negativePrompt: cp.prompt.negativePrompt,
              aspectRatio: cp.prompt.aspectRatio,
              quality: cp.prompt.quality,
            },
            status: 'queued',
            costEstimate: costPerImage,
          },
        });
        jobs.push(this.serializeJob(job));
      } else {
        for (const kw of keywords) {
          const filledPrompt = cp.prompt.promptText.replace(
            /\{\{keyword\}\}/gi,
            kw.keyword,
          );

          const job = await this.prisma.imageGenerationJob.create({
            data: {
              campaignId: BigInt(dto.campaignId),
              promptId: cp.promptId,
              keywordId: kw.id,
              provider,
              model,
              inputParams: {
                promptText: filledPrompt,
                negativePrompt: cp.prompt.negativePrompt,
                aspectRatio: cp.prompt.aspectRatio,
                quality: cp.prompt.quality,
                keyword: kw.keyword,
              },
              status: 'queued',
              costEstimate: costPerImage,
            },
          });
          jobs.push(this.serializeJob(job));
        }
      }
    }

    for (const job of jobs) {
      await this.generationQueue.add('generate-image', { jobId: job.id }, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 10000 },
      });
    }

    return {
      queued: jobs.length,
      estimatedCost: jobs.reduce((sum, j) => sum + (j.costEstimate || 0), 0),
      jobs,
    };
  }

  async processJob(jobId: number) {
    const job = await this.prisma.imageGenerationJob.findUnique({
      where: { id: BigInt(jobId) },
      include: { prompt: true, campaign: { select: { workspaceId: true } } },
    });

    if (!job) throw new NotFoundException('Generation job not found');
    if (job.status !== 'queued' && job.status !== 'failed') return;

    await this.prisma.imageGenerationJob.update({
      where: { id: BigInt(jobId) },
      data: { status: 'processing', startedAt: new Date() },
    });

    try {
      const params = job.inputParams as any;
      const result = await this.aiProvider.generateImage({
        prompt: params.promptText,
        negativePrompt: params.negativePrompt,
        aspectRatio: params.aspectRatio,
        quality: params.quality,
        model: job.model,
      }, job.provider, Number((job as any).campaign?.workspaceId));

      const fileName = `gen_${Number(job.campaignId)}_${Number(job.id)}.${result.mimeType === 'image/jpeg' ? 'jpg' : 'png'}`;

      const image = await this.prisma.generatedImage.create({
        data: {
          jobId: job.id,
          campaignId: job.campaignId,
          fileName,
          mimeType: result.mimeType,
          uploadStatus: result.base64 ? 'pending' : 'pending',
          isAvailable: true,
        },
      });

      await this.prisma.imageGenerationJob.update({
        where: { id: job.id },
        data: {
          status: 'completed',
          completedAt: new Date(),
          actualCost: job.costEstimate,
          providerUsage: {
            model: result.model,
            revisedPrompt: result.revisedPrompt,
            tokensUsed: result.tokensUsed,
          },
        },
      });

      return { jobId: Number(job.id), imageId: Number(image.id), status: 'completed' };
    } catch (err: any) {
      this.logger.error(`Generation job ${jobId} failed: ${err.message}`);

      await this.prisma.imageGenerationJob.update({
        where: { id: BigInt(jobId) },
        data: {
          status: 'failed',
          errorMessage: err.message?.substring(0, 1000),
        },
      });

      throw err;
    }
  }

  async regenerate(workspaceId: number, jobId: number) {
    const job = await this.prisma.imageGenerationJob.findUnique({
      where: { id: BigInt(jobId) },
      include: { campaign: true },
    });

    if (!job) throw new NotFoundException('Job not found');
    if (Number(job.campaign.workspaceId) !== workspaceId) {
      throw new NotFoundException('Job not found');
    }

    await this.prisma.imageGenerationJob.update({
      where: { id: BigInt(jobId) },
      data: { status: 'queued', errorMessage: null, startedAt: null, completedAt: null },
    });

    await this.prisma.generatedImage.deleteMany({ where: { jobId: BigInt(jobId) } });

    await this.generationQueue.add('generate-image', { jobId }, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 10000 },
    });

    return { jobId, status: 'queued' };
  }

  async cancelJob(workspaceId: number, jobId: number) {
    const job = await this.prisma.imageGenerationJob.findUnique({
      where: { id: BigInt(jobId) },
      include: { campaign: true },
    });

    if (!job) throw new NotFoundException('Job not found');
    if (Number(job.campaign.workspaceId) !== workspaceId) {
      throw new NotFoundException('Job not found');
    }
    if (job.status !== 'queued') {
      throw new BadRequestException('Only queued jobs can be cancelled');
    }

    await this.prisma.imageGenerationJob.update({
      where: { id: BigInt(jobId) },
      data: { status: 'cancelled' },
    });

    return { jobId, status: 'cancelled' };
  }

  async getJobs(workspaceId: number, campaignId: number, status?: string) {
    const jobs = await this.prisma.imageGenerationJob.findMany({
      where: {
        campaignId: BigInt(campaignId),
        campaign: { workspaceId: BigInt(workspaceId) },
        ...(status ? { status } : {}),
      },
      include: {
        prompt: { select: { name: true } },
        keyword: { select: { keyword: true } },
        image: { select: { id: true, fileName: true, uploadStatus: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return jobs.map((j) => ({
      ...this.serializeJob(j),
      promptName: j.prompt.name,
      keyword: j.keyword?.keyword || null,
      image: j.image ? {
        id: Number(j.image.id),
        fileName: j.image.fileName,
        uploadStatus: j.image.uploadStatus,
      } : null,
    }));
  }

  async getJobDetail(workspaceId: number, jobId: number) {
    const job = await this.prisma.imageGenerationJob.findUnique({
      where: { id: BigInt(jobId) },
      include: {
        campaign: { select: { workspaceId: true, name: true } },
        prompt: { select: { name: true, promptText: true } },
        keyword: { select: { keyword: true } },
        image: true,
      },
    });

    if (!job || Number(job.campaign.workspaceId) !== workspaceId) {
      throw new NotFoundException('Job not found');
    }

    return {
      ...this.serializeJob(job),
      campaignName: job.campaign.name,
      promptName: job.prompt.name,
      promptText: job.prompt.promptText,
      keyword: job.keyword?.keyword || null,
      image: job.image ? {
        id: Number(job.image.id),
        fileName: job.image.fileName,
        mimeType: job.image.mimeType,
        fileSize: job.image.fileSize ? Number(job.image.fileSize) : null,
        width: job.image.width,
        height: job.image.height,
        uploadStatus: job.image.uploadStatus,
        isAvailable: job.image.isAvailable,
      } : null,
    };
  }

  async getStats(workspaceId: number, campaignId: number) {
    const where = {
      campaignId: BigInt(campaignId),
      campaign: { workspaceId: BigInt(workspaceId) },
    };

    const [total, queued, processing, completed, failed, cancelled] = await Promise.all([
      this.prisma.imageGenerationJob.count({ where }),
      this.prisma.imageGenerationJob.count({ where: { ...where, status: 'queued' } }),
      this.prisma.imageGenerationJob.count({ where: { ...where, status: 'processing' } }),
      this.prisma.imageGenerationJob.count({ where: { ...where, status: 'completed' } }),
      this.prisma.imageGenerationJob.count({ where: { ...where, status: 'failed' } }),
      this.prisma.imageGenerationJob.count({ where: { ...where, status: 'cancelled' } }),
    ]);

    const costResult = await this.prisma.imageGenerationJob.aggregate({
      where: { ...where, status: 'completed' },
      _sum: { actualCost: true },
    });

    return {
      total,
      queued,
      processing,
      completed,
      failed,
      cancelled,
      totalCost: costResult._sum.actualCost ? Number(costResult._sum.actualCost) : 0,
    };
  }

  private serializeJob(job: any) {
    return {
      id: Number(job.id),
      campaignId: Number(job.campaignId),
      promptId: Number(job.promptId),
      keywordId: job.keywordId ? Number(job.keywordId) : null,
      provider: job.provider,
      model: job.model,
      inputParams: job.inputParams,
      status: job.status,
      errorMessage: job.errorMessage,
      costEstimate: job.costEstimate ? Number(job.costEstimate) : null,
      actualCost: job.actualCost ? Number(job.actualCost) : null,
      providerUsage: job.providerUsage,
      startedAt: job.startedAt?.toISOString() || null,
      completedAt: job.completedAt?.toISOString() || null,
      createdAt: job.createdAt.toISOString(),
    };
  }
}
