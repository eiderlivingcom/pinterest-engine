import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(private prisma: PrismaService) {}

  async getDashboardOverview(workspaceId: number) {
    const wsId = BigInt(workspaceId);

    const [
      campaignCount,
      keywordCount,
      pinCount,
      publishedCount,
      queuedCount,
      failedCount,
      accountCount,
      boardCount,
    ] = await Promise.all([
      this.prisma.campaign.count({ where: { workspaceId: wsId } }),
      this.prisma.campaignKeyword.count({
        where: { campaign: { workspaceId: wsId } },
      }),
      this.prisma.pin.count({
        where: { campaign: { workspaceId: wsId } },
      }),
      this.prisma.publishingQueueItem.count({
        where: {
          pin: { campaign: { workspaceId: wsId } },
          status: 'published',
        },
      }),
      this.prisma.publishingQueueItem.count({
        where: {
          pin: { campaign: { workspaceId: wsId } },
          status: { in: ['queued', 'scheduled'] },
        },
      }),
      this.prisma.publishingQueueItem.count({
        where: {
          pin: { campaign: { workspaceId: wsId } },
          status: 'failed',
        },
      }),
      this.prisma.pinterestAccount.count({ where: { workspaceId: wsId } }),
      this.prisma.pinterestBoard.count({ where: { workspaceId: wsId } }),
    ]);

    return {
      campaigns: campaignCount,
      keywords: keywordCount,
      pins: pinCount,
      published: publishedCount,
      queued: queuedCount,
      failed: failedCount,
      accounts: accountCount,
      boards: boardCount,
    };
  }

  async getPinPerformance(workspaceId: number, days = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const analytics = await this.prisma.pinterestAnalytic.findMany({
      where: {
        pin: { campaign: { workspaceId: BigInt(workspaceId) } },
        date: { gte: since },
      },
      include: {
        pin: { select: { id: true, title: true, campaignId: true } },
      },
      orderBy: { date: 'desc' },
    });

    const totals = {
      impressions: 0,
      saves: 0,
      pinClicks: 0,
      outboundClicks: 0,
    };

    const dailyMap = new Map<string, { impressions: number; saves: number; pinClicks: number; outboundClicks: number }>();
    const pinMap = new Map<number, { pinId: number; title: string; impressions: number; saves: number; pinClicks: number; outboundClicks: number }>();

    for (const a of analytics) {
      totals.impressions += a.impressions;
      totals.saves += a.saves;
      totals.pinClicks += a.pinClicks;
      totals.outboundClicks += a.outboundClicks;

      const dateKey = a.date.toISOString().split('T')[0];
      const existing = dailyMap.get(dateKey) || { impressions: 0, saves: 0, pinClicks: 0, outboundClicks: 0 };
      existing.impressions += a.impressions;
      existing.saves += a.saves;
      existing.pinClicks += a.pinClicks;
      existing.outboundClicks += a.outboundClicks;
      dailyMap.set(dateKey, existing);

      const pinId = Number(a.pin.id);
      const pinEntry = pinMap.get(pinId) || {
        pinId,
        title: a.pin.title,
        impressions: 0,
        saves: 0,
        pinClicks: 0,
        outboundClicks: 0,
      };
      pinEntry.impressions += a.impressions;
      pinEntry.saves += a.saves;
      pinEntry.pinClicks += a.pinClicks;
      pinEntry.outboundClicks += a.outboundClicks;
      pinMap.set(pinId, pinEntry);
    }

    const daily = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({ date, ...data }));

    const topPins = Array.from(pinMap.values())
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 20);

    return { totals, daily, topPins, days };
  }

  async getCampaignStats(workspaceId: number) {
    const campaigns = await this.prisma.campaign.findMany({
      where: { workspaceId: BigInt(workspaceId) },
      include: {
        _count: {
          select: {
            keywords: true,
            pins: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const results = [];
    for (const c of campaigns) {
      const publishedCount = await this.prisma.publishingQueueItem.count({
        where: { pin: { campaignId: c.id }, status: 'published' },
      });

      results.push({
        id: Number(c.id),
        name: c.name,
        status: c.status,
        primaryKeyword: c.primaryKeyword,
        keywords: c._count.keywords,
        pins: c._count.pins,
        published: publishedCount,
        createdAt: c.createdAt,
      });
    }

    return results;
  }

  async getPublishingTimeline(workspaceId: number, days = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const items = await this.prisma.publishingQueueItem.findMany({
      where: {
        pin: { campaign: { workspaceId: BigInt(workspaceId) } },
        publishedAt: { gte: since },
        status: 'published',
      },
      select: {
        id: true,
        publishedAt: true,
        publishMethod: true,
      },
      orderBy: { publishedAt: 'asc' },
    });

    const dailyMap = new Map<string, { api: number; extension: number; total: number }>();

    for (const item of items) {
      if (!item.publishedAt) continue;
      const dateKey = item.publishedAt.toISOString().split('T')[0];
      const entry = dailyMap.get(dateKey) || { api: 0, extension: 0, total: 0 };
      if (item.publishMethod === 'extension') {
        entry.extension++;
      } else {
        entry.api++;
      }
      entry.total++;
      dailyMap.set(dateKey, entry);
    }

    return Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({ date, ...data }));
  }

  async getKeywordInsights(workspaceId: number) {
    const keywords = await this.prisma.campaignKeyword.findMany({
      where: { campaign: { workspaceId: BigInt(workspaceId) } },
      select: {
        id: true,
        keyword: true,
        intent: true,
        relevanceScore: true,
        opportunityScore: true,
        isPrimary: true,
        isQualified: true,
        source: true,
      },
      orderBy: { relevanceScore: 'desc' },
      take: 100,
    });

    const intentBreakdown: Record<string, number> = {};
    const sourceBreakdown: Record<string, number> = {};
    let qualified = 0;
    let primary = 0;

    for (const k of keywords) {
      const intent = k.intent || 'unknown';
      intentBreakdown[intent] = (intentBreakdown[intent] || 0) + 1;
      sourceBreakdown[k.source] = (sourceBreakdown[k.source] || 0) + 1;
      if (k.isQualified) qualified++;
      if (k.isPrimary) primary++;
    }

    return {
      total: keywords.length,
      qualified,
      primary,
      intentBreakdown,
      sourceBreakdown,
      topKeywords: keywords.slice(0, 20).map((k) => ({
        id: Number(k.id),
        keyword: k.keyword,
        intent: k.intent,
        relevanceScore: k.relevanceScore ? Number(k.relevanceScore) : null,
        opportunityScore: k.opportunityScore ? Number(k.opportunityScore) : null,
        isPrimary: k.isPrimary,
        isQualified: k.isQualified,
      })),
    };
  }

  async getRecentActivity(workspaceId: number, limit = 50) {
    const logs = await this.prisma.publishingLog.findMany({
      where: {
        queueItem: { pin: { campaign: { workspaceId: BigInt(workspaceId) } } },
      },
      include: {
        queueItem: {
          select: {
            pin: { select: { title: true } },
            publishMethod: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return logs.map((l) => ({
      id: Number(l.id),
      action: l.action,
      status: l.status,
      pinTitle: l.queueItem?.pin?.title || 'Unknown',
      publishMethod: l.queueItem?.publishMethod || 'unknown',
      details: l.details,
      createdAt: l.createdAt,
    }));
  }
}
