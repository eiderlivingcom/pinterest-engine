import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePromptDto } from './dto/create-prompt.dto';
import { UpdatePromptDto } from './dto/update-prompt.dto';

@Injectable()
export class PromptService {
  constructor(private prisma: PrismaService) {}

  async create(workspaceId: number, dto: CreatePromptDto) {
    const prompt = await this.prisma.promptTemplate.create({
      data: {
        workspaceId: BigInt(workspaceId),
        name: dto.name,
        promptText: dto.promptText,
        category: dto.category,
        aiProvider: dto.aiProvider,
        model: dto.model,
        aspectRatio: dto.aspectRatio ?? '2:3',
        quality: dto.quality,
        negativePrompt: dto.negativePrompt,
        isActive: dto.isActive ?? true,
        version: 1,
      },
    });

    return this.serialize(prompt);
  }

  async findAll(workspaceId: number, category?: string, activeOnly?: boolean) {
    const prompts = await this.prisma.promptTemplate.findMany({
      where: {
        workspaceId: BigInt(workspaceId),
        ...(category ? { category } : {}),
        ...(activeOnly ? { isActive: true } : {}),
      },
      include: {
        _count: { select: { references: true, campaignPrompts: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return prompts.map((p) => this.serializeWithCounts(p));
  }

  async findOne(workspaceId: number, promptId: number) {
    const prompt = await this.prisma.promptTemplate.findFirst({
      where: {
        id: BigInt(promptId),
        workspaceId: BigInt(workspaceId),
      },
      include: {
        references: { orderBy: { sortOrder: 'asc' } },
        campaignPrompts: {
          include: { campaign: { select: { id: true, name: true, status: true } } },
        },
      },
    });

    if (!prompt) throw new NotFoundException('Prompt template not found');

    return this.serializeDetail(prompt);
  }

  async update(workspaceId: number, promptId: number, dto: UpdatePromptDto) {
    const existing = await this.ensureExists(workspaceId, promptId);

    const prompt = await this.prisma.promptTemplate.update({
      where: { id: BigInt(promptId) },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.promptText !== undefined && { promptText: dto.promptText }),
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.aiProvider !== undefined && { aiProvider: dto.aiProvider }),
        ...(dto.model !== undefined && { model: dto.model }),
        ...(dto.aspectRatio !== undefined && { aspectRatio: dto.aspectRatio }),
        ...(dto.quality !== undefined && { quality: dto.quality }),
        ...(dto.negativePrompt !== undefined && { negativePrompt: dto.negativePrompt }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        version: existing.version + 1,
      },
    });

    return this.serialize(prompt);
  }

  async duplicate(workspaceId: number, promptId: number) {
    const source = await this.ensureExists(workspaceId, promptId);

    const prompt = await this.prisma.promptTemplate.create({
      data: {
        workspaceId: BigInt(workspaceId),
        name: `${source.name} (Copy)`,
        promptText: source.promptText,
        category: source.category,
        aiProvider: source.aiProvider,
        model: source.model,
        aspectRatio: source.aspectRatio,
        quality: source.quality,
        negativePrompt: source.negativePrompt,
        isActive: true,
        version: 1,
      },
    });

    return this.serialize(prompt);
  }

  async remove(workspaceId: number, promptId: number) {
    await this.ensureExists(workspaceId, promptId);

    await this.prisma.promptTemplate.delete({
      where: { id: BigInt(promptId) },
    });
  }

  async addReference(
    workspaceId: number,
    promptId: number,
    file: { fileName: string; mimeType: string; fileSize: number; width?: number; height?: number },
  ) {
    await this.ensureExists(workspaceId, promptId);

    const maxSort = await this.prisma.promptReference.aggregate({
      where: { promptId: BigInt(promptId) },
      _max: { sortOrder: true },
    });

    const ref = await this.prisma.promptReference.create({
      data: {
        promptId: BigInt(promptId),
        fileName: file.fileName,
        mimeType: file.mimeType,
        fileSize: BigInt(file.fileSize),
        width: file.width,
        height: file.height,
        sortOrder: (maxSort._max.sortOrder ?? -1) + 1,
      },
    });

    return this.serializeReference(ref);
  }

  async removeReference(workspaceId: number, promptId: number, referenceId: number) {
    await this.ensureExists(workspaceId, promptId);

    const ref = await this.prisma.promptReference.findFirst({
      where: { id: BigInt(referenceId), promptId: BigInt(promptId) },
    });

    if (!ref) throw new NotFoundException('Reference not found');

    await this.prisma.promptReference.delete({
      where: { id: BigInt(referenceId) },
    });
  }

  async getReferences(workspaceId: number, promptId: number) {
    await this.ensureExists(workspaceId, promptId);

    const refs = await this.prisma.promptReference.findMany({
      where: { promptId: BigInt(promptId) },
      orderBy: { sortOrder: 'asc' },
    });

    return refs.map((r) => this.serializeReference(r));
  }

  async assignToCampaign(workspaceId: number, campaignId: number, promptIds: number[]) {
    await this.prisma.campaign.findFirstOrThrow({
      where: { id: BigInt(campaignId), workspaceId: BigInt(workspaceId), deletedAt: null },
    }).catch(() => { throw new NotFoundException('Campaign not found'); });

    for (const pid of promptIds) {
      await this.ensureExists(workspaceId, pid);
    }

    const existing = await this.prisma.campaignPrompt.findMany({
      where: { campaignId: BigInt(campaignId) },
      select: { promptId: true },
    });
    const existingIds = new Set(existing.map((e) => Number(e.promptId)));

    const toAdd = promptIds.filter((id) => !existingIds.has(id));

    if (toAdd.length > 0) {
      const maxSort = await this.prisma.campaignPrompt.aggregate({
        where: { campaignId: BigInt(campaignId) },
        _max: { sortOrder: true },
      });
      let nextSort = (maxSort._max.sortOrder ?? -1) + 1;

      await this.prisma.campaignPrompt.createMany({
        data: toAdd.map((pid) => ({
          campaignId: BigInt(campaignId),
          promptId: BigInt(pid),
          sortOrder: nextSort++,
        })),
      });
    }

    return { assigned: toAdd.length, total: existingIds.size + toAdd.length };
  }

  async unassignFromCampaign(workspaceId: number, campaignId: number, promptId: number) {
    await this.prisma.campaignPrompt.deleteMany({
      where: {
        campaignId: BigInt(campaignId),
        promptId: BigInt(promptId),
      },
    });
  }

  async getCampaignPrompts(workspaceId: number, campaignId: number) {
    const assignments = await this.prisma.campaignPrompt.findMany({
      where: { campaignId: BigInt(campaignId) },
      include: {
        prompt: {
          include: { _count: { select: { references: true } } },
        },
      },
      orderBy: { sortOrder: 'asc' },
    });

    return assignments.map((a) => ({
      assignmentId: Number(a.id),
      sortOrder: a.sortOrder,
      ...this.serializeWithCounts(a.prompt as any),
    }));
  }

  async getCategories(workspaceId: number) {
    const result = await this.prisma.promptTemplate.groupBy({
      by: ['category'],
      where: { workspaceId: BigInt(workspaceId), category: { not: null } },
      _count: true,
    });

    return result
      .filter((r) => r.category)
      .map((r) => ({ category: r.category, count: r._count }));
  }

  private async ensureExists(workspaceId: number, promptId: number) {
    const prompt = await this.prisma.promptTemplate.findFirst({
      where: {
        id: BigInt(promptId),
        workspaceId: BigInt(workspaceId),
      },
    });

    if (!prompt) throw new NotFoundException('Prompt template not found');
    return prompt;
  }

  private serialize(prompt: any) {
    return {
      id: Number(prompt.id),
      name: prompt.name,
      promptText: prompt.promptText,
      category: prompt.category,
      aiProvider: prompt.aiProvider,
      model: prompt.model,
      aspectRatio: prompt.aspectRatio,
      quality: prompt.quality,
      negativePrompt: prompt.negativePrompt,
      isActive: prompt.isActive,
      version: prompt.version,
      createdAt: prompt.createdAt.toISOString(),
      updatedAt: prompt.updatedAt.toISOString(),
    };
  }

  private serializeWithCounts(prompt: any) {
    return {
      ...this.serialize(prompt),
      referenceCount: prompt._count?.references ?? 0,
      campaignCount: prompt._count?.campaignPrompts ?? 0,
    };
  }

  private serializeDetail(prompt: any) {
    return {
      ...this.serialize(prompt),
      references: prompt.references.map((r: any) => this.serializeReference(r)),
      campaigns: prompt.campaignPrompts.map((cp: any) => ({
        id: Number(cp.campaign.id),
        name: cp.campaign.name,
        status: cp.campaign.status,
      })),
    };
  }

  private serializeReference(ref: any) {
    return {
      id: Number(ref.id),
      fileName: ref.fileName,
      driveFileId: ref.driveFileId,
      mimeType: ref.mimeType,
      fileSize: Number(ref.fileSize),
      width: ref.width,
      height: ref.height,
      sortOrder: ref.sortOrder,
      createdAt: ref.createdAt.toISOString(),
    };
  }
}
