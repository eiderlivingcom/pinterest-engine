import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ResearchService {
  private readonly logger = new Logger(ResearchService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('research') private readonly researchQueue: Queue,
  ) {}

  async startResearch(campaignId: number, workspaceId: number, runType: string = 'full') {
    const campaign = await this.prisma.campaign.findFirst({
      where: { id: BigInt(campaignId), workspaceId: BigInt(workspaceId), deletedAt: null },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');
    if (campaign.status === 'archived') {
      throw new BadRequestException('Cannot research an archived campaign');
    }

    const activeRun = await this.prisma.researchRun.findFirst({
      where: { campaignId: BigInt(campaignId), status: 'running' },
    });
    if (activeRun) {
      throw new BadRequestException('A research run is already in progress');
    }

    const job = await this.researchQueue.add(
      'research',
      { campaignId, runType },
      {
        attempts: 2,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    );

    this.logger.log(`Queued research job ${job.id} for campaign ${campaignId}`);

    return { jobId: job.id, message: `Research ${runType} run queued` };
  }

  async getRuns(campaignId: number, workspaceId: number) {
    await this.ensureCampaign(campaignId, workspaceId);

    const runs = await this.prisma.researchRun.findMany({
      where: { campaignId: BigInt(campaignId) },
      orderBy: { startedAt: 'desc' },
      take: 20,
      include: {
        _count: { select: { tasks: true } },
      },
    });

    return runs.map((r) => ({
      id: Number(r.id),
      campaignId: Number(r.campaignId),
      runType: r.runType,
      status: r.status,
      startedAt: r.startedAt,
      completedAt: r.completedAt,
      keywordsFound: r.keywordsFound,
      keywordsQualified: r.keywordsQualified,
      errorMessage: r.errorMessage,
      taskCount: r._count.tasks,
    }));
  }

  async getRunDetail(runId: number, workspaceId: number) {
    const run = await this.prisma.researchRun.findUnique({
      where: { id: BigInt(runId) },
      include: {
        tasks: { orderBy: { startedAt: 'asc' } },
        campaign: { select: { workspaceId: true } },
      },
    });
    if (!run || Number(run.campaign.workspaceId) !== workspaceId) {
      throw new NotFoundException('Research run not found');
    }

    return {
      id: Number(run.id),
      campaignId: Number(run.campaignId),
      runType: run.runType,
      status: run.status,
      startedAt: run.startedAt,
      completedAt: run.completedAt,
      keywordsFound: run.keywordsFound,
      keywordsQualified: run.keywordsQualified,
      errorMessage: run.errorMessage,
      tasks: run.tasks.map((t) => ({
        id: Number(t.id),
        agentType: t.agentType,
        status: t.status,
        startedAt: t.startedAt,
        completedAt: t.completedAt,
        outputData: t.outputData,
        errorMessage: t.errorMessage,
      })),
    };
  }

  async getKeywords(campaignId: number, workspaceId: number, qualified?: boolean) {
    await this.ensureCampaign(campaignId, workspaceId);

    const where: any = { campaignId: BigInt(campaignId) };
    if (qualified !== undefined) where.isQualified = qualified;

    const keywords = await this.prisma.campaignKeyword.findMany({
      where,
      orderBy: [{ relevanceScore: 'desc' }, { opportunityScore: 'desc' }],
    });

    return keywords.map((k) => ({
      id: Number(k.id),
      keyword: k.keyword,
      normalized: k.normalized,
      source: k.source,
      intent: k.intent,
      relevanceScore: k.relevanceScore ? Number(k.relevanceScore) : null,
      opportunityScore: k.opportunityScore ? Number(k.opportunityScore) : null,
      isPrimary: k.isPrimary,
      isQualified: k.isQualified,
      firstSeenAt: k.firstSeenAt,
      lastSeenAt: k.lastSeenAt,
    }));
  }

  async getKeywordStats(campaignId: number, workspaceId: number) {
    await this.ensureCampaign(campaignId, workspaceId);
    const cid = BigInt(campaignId);

    const [total, qualified, bySource, byIntent, runs] = await Promise.all([
      this.prisma.campaignKeyword.count({ where: { campaignId: cid } }),
      this.prisma.campaignKeyword.count({ where: { campaignId: cid, isQualified: true } }),
      this.prisma.campaignKeyword.groupBy({
        by: ['source'],
        where: { campaignId: cid },
        _count: true,
      }),
      this.prisma.campaignKeyword.groupBy({
        by: ['intent'],
        where: { campaignId: cid },
        _count: true,
      }),
      this.prisma.researchRun.count({ where: { campaignId: cid } }),
    ]);

    return {
      total,
      qualified,
      runs,
      bySource: bySource.map((s) => ({ source: s.source, count: s._count })),
      byIntent: byIntent.map((i) => ({ intent: i.intent, count: i._count })),
    };
  }

  private async ensureCampaign(campaignId: number, workspaceId: number) {
    const campaign = await this.prisma.campaign.findFirst({
      where: { id: BigInt(campaignId), workspaceId: BigInt(workspaceId), deletedAt: null },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');
    return campaign;
  }
}
