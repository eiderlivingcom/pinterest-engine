import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';

const STATUS_TRANSITIONS: Record<string, string[]> = {
  draft: ['active', 'archived'],
  active: ['paused', 'completed', 'archived'],
  paused: ['active', 'archived'],
  completed: ['archived'],
  archived: ['draft'],
};

@Injectable()
export class CampaignService {
  constructor(private prisma: PrismaService) {}

  async create(workspaceId: number, dto: CreateCampaignDto) {
    const campaign = await this.prisma.campaign.create({
      data: {
        workspaceId: BigInt(workspaceId),
        name: dto.name,
        primaryKeyword: dto.primaryKeyword,
        destinationUrl: dto.destinationUrl,
        description: dto.description,
        pinCountRequested: dto.pinCountRequested,
        pinterestAccountId: dto.pinterestAccountId
          ? BigInt(dto.pinterestAccountId)
          : null,
        driveFolderId: dto.driveFolderId,
        autopilotEnabled: dto.autopilotEnabled ?? false,
        autopilotConfig: dto.autopilotConfig ?? undefined,
        status: 'draft',
      },
    });

    return this.serialize(campaign);
  }

  async findAll(workspaceId: number, status?: string) {
    const campaigns = await this.prisma.campaign.findMany({
      where: {
        workspaceId: BigInt(workspaceId),
        deletedAt: null,
        ...(status ? { status } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    return campaigns.map((c) => this.serialize(c));
  }

  async findOne(workspaceId: number, campaignId: number) {
    const campaign = await this.prisma.campaign.findFirst({
      where: {
        id: BigInt(campaignId),
        workspaceId: BigInt(workspaceId),
        deletedAt: null,
      },
      include: {
        _count: {
          select: {
            keywords: true,
            generatedImages: true,
            pins: true,
            researchRuns: true,
          },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.serializeDetail(campaign);
  }

  async update(workspaceId: number, campaignId: number, dto: UpdateCampaignDto) {
    await this.ensureExists(workspaceId, campaignId);

    const campaign = await this.prisma.campaign.update({
      where: { id: BigInt(campaignId) },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.primaryKeyword !== undefined && { primaryKeyword: dto.primaryKeyword }),
        ...(dto.destinationUrl !== undefined && { destinationUrl: dto.destinationUrl }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.pinCountRequested !== undefined && { pinCountRequested: dto.pinCountRequested }),
        ...(dto.pinterestAccountId !== undefined && {
          pinterestAccountId: dto.pinterestAccountId ? BigInt(dto.pinterestAccountId) : null,
        }),
        ...(dto.driveFolderId !== undefined && { driveFolderId: dto.driveFolderId }),
        ...(dto.autopilotEnabled !== undefined && { autopilotEnabled: dto.autopilotEnabled }),
        ...(dto.autopilotConfig !== undefined && { autopilotConfig: dto.autopilotConfig }),
      },
    });

    return this.serialize(campaign);
  }

  async updateStatus(workspaceId: number, campaignId: number, newStatus: string) {
    const campaign = await this.ensureExists(workspaceId, campaignId);
    const allowed = STATUS_TRANSITIONS[campaign.status];

    if (!allowed || !allowed.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot transition from '${campaign.status}' to '${newStatus}'. Allowed: ${allowed?.join(', ') ?? 'none'}`,
      );
    }

    const updated = await this.prisma.campaign.update({
      where: { id: BigInt(campaignId) },
      data: { status: newStatus },
    });

    return this.serialize(updated);
  }

  async duplicate(workspaceId: number, campaignId: number) {
    const source = await this.ensureExists(workspaceId, campaignId);

    const campaign = await this.prisma.campaign.create({
      data: {
        workspaceId: BigInt(workspaceId),
        name: `${source.name} (Copy)`,
        primaryKeyword: source.primaryKeyword,
        destinationUrl: source.destinationUrl,
        description: source.description,
        pinCountRequested: source.pinCountRequested,
        pinterestAccountId: source.pinterestAccountId,
        driveFolderId: source.driveFolderId,
        autopilotEnabled: source.autopilotEnabled,
        autopilotConfig: source.autopilotConfig ?? undefined,
        researchConfig: source.researchConfig ?? undefined,
        publishingConfig: source.publishingConfig ?? undefined,
        status: 'draft',
      },
    });

    return this.serialize(campaign);
  }

  async softDelete(workspaceId: number, campaignId: number) {
    await this.ensureExists(workspaceId, campaignId);

    await this.prisma.campaign.update({
      where: { id: BigInt(campaignId) },
      data: { deletedAt: new Date() },
    });
  }

  async getStats(workspaceId: number) {
    const [total, draft, active, paused, completed] = await Promise.all([
      this.prisma.campaign.count({
        where: { workspaceId: BigInt(workspaceId), deletedAt: null },
      }),
      this.prisma.campaign.count({
        where: { workspaceId: BigInt(workspaceId), deletedAt: null, status: 'draft' },
      }),
      this.prisma.campaign.count({
        where: { workspaceId: BigInt(workspaceId), deletedAt: null, status: 'active' },
      }),
      this.prisma.campaign.count({
        where: { workspaceId: BigInt(workspaceId), deletedAt: null, status: 'paused' },
      }),
      this.prisma.campaign.count({
        where: { workspaceId: BigInt(workspaceId), deletedAt: null, status: 'completed' },
      }),
    ]);

    return { total, draft, active, paused, completed };
  }

  private async ensureExists(workspaceId: number, campaignId: number) {
    const campaign = await this.prisma.campaign.findFirst({
      where: {
        id: BigInt(campaignId),
        workspaceId: BigInt(workspaceId),
        deletedAt: null,
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return campaign;
  }

  private serialize(campaign: any) {
    return {
      id: Number(campaign.id),
      name: campaign.name,
      primaryKeyword: campaign.primaryKeyword,
      destinationUrl: campaign.destinationUrl,
      description: campaign.description,
      pinCountRequested: campaign.pinCountRequested,
      status: campaign.status,
      autopilotEnabled: campaign.autopilotEnabled,
      autopilotConfig: campaign.autopilotConfig,
      pinterestAccountId: campaign.pinterestAccountId
        ? Number(campaign.pinterestAccountId)
        : null,
      driveFolderId: campaign.driveFolderId,
      createdAt: campaign.createdAt.toISOString(),
      updatedAt: campaign.updatedAt.toISOString(),
    };
  }

  private serializeDetail(campaign: any) {
    return {
      ...this.serialize(campaign),
      counts: {
        keywords: campaign._count.keywords,
        images: campaign._count.generatedImages,
        pins: campaign._count.pins,
        researchRuns: campaign._count.researchRuns,
      },
    };
  }
}
