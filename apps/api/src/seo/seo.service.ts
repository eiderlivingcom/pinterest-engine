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
import { GenerateSeoDto, UpdatePinSeoDto } from './dto/generate-seo.dto';

const TITLE_MAX = 100;
const DESCRIPTION_MAX = 500;
const ALT_TEXT_MAX = 500;

@Injectable()
export class SeoService {
  private readonly logger = new Logger(SeoService.name);

  constructor(
    private prisma: PrismaService,
    private aiProvider: AiProviderService,
    @InjectQueue('seo') private seoQueue: Queue,
  ) {}

  async startBatchGeneration(workspaceId: number, dto: GenerateSeoDto) {
    const campaign = await this.prisma.campaign.findFirst({
      where: { id: BigInt(dto.campaignId), workspaceId: BigInt(workspaceId), deletedAt: null },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const images = await this.prisma.generatedImage.findMany({
      where: {
        campaignId: BigInt(dto.campaignId),
        isAvailable: true,
        pin: null,
      },
      include: {
        job: {
          select: {
            promptId: true,
            keywordId: true,
            inputParams: true,
            prompt: { select: { name: true } },
            keyword: { select: { keyword: true } },
          },
        },
      },
    });

    if (images.length === 0) {
      throw new BadRequestException('No images without SEO content found');
    }

    await this.seoQueue.add('batch-seo', {
      workspaceId,
      campaignId: dto.campaignId,
      imageIds: images.map((i) => Number(i.id)),
      providerOverride: dto.providerOverride,
      destinationUrl: campaign.destinationUrl,
      primaryKeyword: campaign.primaryKeyword,
    }, {
      attempts: 2,
      backoff: { type: 'exponential', delay: 15000 },
    });

    return {
      queued: images.length,
      message: `SEO generation queued for ${images.length} images`,
    };
  }

  async processBatch(
    workspaceId: number,
    campaignId: number,
    imageIds: number[],
    providerOverride?: string,
    destinationUrl?: string,
    primaryKeyword?: string,
  ) {
    const keywords = await this.prisma.campaignKeyword.findMany({
      where: { campaignId: BigInt(campaignId), isQualified: true },
    });

    const boards = await this.prisma.pinterestBoard.findMany({
      where: {
        workspaceId: BigInt(workspaceId),
        isPublishingTarget: true,
      },
      include: {
        keywordMappings: {
          include: { keyword: true },
        },
      },
    });

    const existingTitles = new Set<string>();
    const existingPins = await this.prisma.pin.findMany({
      where: { campaignId: BigInt(campaignId) },
      select: { title: true },
    });
    existingPins.forEach((p) => existingTitles.add(p.title.toLowerCase()));

    let keywordIndex = 0;
    const created: any[] = [];

    for (const imageId of imageIds) {
      try {
        const image = await this.prisma.generatedImage.findUnique({
          where: { id: BigInt(imageId) },
          include: {
            job: {
              select: {
                inputParams: true,
                keyword: { select: { id: true, keyword: true } },
                prompt: { select: { name: true } },
              },
            },
          },
        });

        if (!image) continue;

        const jobKeyword = image.job.keyword?.keyword || null;
        const allocatedKeyword = jobKeyword
          || (keywords.length > 0 ? keywords[keywordIndex % keywords.length].keyword : null);

        if (!jobKeyword && keywords.length > 0) keywordIndex++;

        const secondaryKw = keywords.length > 1
          ? keywords[(keywordIndex + Math.floor(imageIds.length / 2)) % keywords.length].keyword
          : null;

        const seoContent = await this.generateSeoContent(
          primaryKeyword || '',
          allocatedKeyword || '',
          secondaryKw,
          image.job.prompt?.name || '',
          destinationUrl || '',
          existingTitles,
          providerOverride,
          workspaceId,
        );

        const matchedBoard = this.matchBoard(boards, allocatedKeyword, primaryKeyword || null);

        const pin = await this.prisma.pin.create({
          data: {
            campaignId: BigInt(campaignId),
            imageId: BigInt(imageId),
            keywordId: image.job.keyword?.id || null,
            boardId: matchedBoard ? BigInt(matchedBoard) : null,
            title: seoContent.title,
            description: seoContent.description,
            altText: seoContent.altText,
            destinationUrl: destinationUrl || '',
            secondaryKeyword: secondaryKw,
            approvalStatus: 'pending',
          },
        });

        existingTitles.add(seoContent.title.toLowerCase());
        created.push(this.serializePin(pin));
      } catch (err: any) {
        this.logger.error(`SEO generation failed for image ${imageId}: ${err.message}`);
      }
    }

    return { created: created.length, failed: imageIds.length - created.length, pins: created };
  }

  private async generateSeoContent(
    primaryKeyword: string,
    keyword: string,
    secondaryKeyword: string | null,
    promptName: string,
    destinationUrl: string,
    existingTitles: Set<string>,
    providerOverride?: string,
    workspaceId?: number,
  ) {
    const keywordPhrase = keyword || primaryKeyword;
    const secondaryPhrase = secondaryKeyword ? `, secondary keyword: "${secondaryKeyword}"` : '';

    const systemPrompt = `You are a Pinterest SEO expert. Generate unique, engaging Pin content optimized for Pinterest search. Return JSON only, no markdown.`;

    const prompt = `Generate a Pinterest Pin title, description, and alt text for an image.

Context:
- Primary keyword: "${primaryKeyword}"
- Target keyword: "${keywordPhrase}"${secondaryPhrase}
- Image prompt used: "${promptName}"
- Destination URL: "${destinationUrl}"

Requirements:
- Title: max ${TITLE_MAX} chars, include the target keyword naturally, make it compelling
- Description: max ${DESCRIPTION_MAX} chars, include keyword in first sentence, add 3-5 relevant hashtags, use a call-to-action
- Alt text: max ${ALT_TEXT_MAX} chars, describe the image naturally for accessibility, include keyword

Avoid these already-used titles: ${Array.from(existingTitles).slice(-20).join(', ') || 'none'}

Return as JSON: {"title": "...", "description": "...", "altText": "..."}`;

    try {
      const result = await this.aiProvider.generateText(
        { prompt, systemPrompt, maxTokens: 500, temperature: 0.8 },
        providerOverride,
        workspaceId,
      );

      const parsed = JSON.parse(
        result.text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim(),
      );

      return {
        title: (parsed.title || '').substring(0, TITLE_MAX),
        description: (parsed.description || '').substring(0, DESCRIPTION_MAX),
        altText: (parsed.altText || parsed.alt_text || '').substring(0, ALT_TEXT_MAX),
      };
    } catch (err: any) {
      this.logger.warn(`AI SEO generation failed, using template: ${err.message}`);
      return this.templateFallback(keywordPhrase, primaryKeyword, promptName);
    }
  }

  private templateFallback(keyword: string, primaryKeyword: string, promptName: string) {
    const kw = keyword || primaryKeyword || 'Pin';
    return {
      title: `${kw} - ${promptName}`.substring(0, TITLE_MAX),
      description: `Discover ${kw}. ${promptName}. Click to learn more! #${primaryKeyword.replace(/\s+/g, '')} #pinterest`.substring(0, DESCRIPTION_MAX),
      altText: `${promptName} featuring ${kw}`.substring(0, ALT_TEXT_MAX),
    };
  }

  private matchBoard(
    boards: any[],
    keyword: string | null,
    primaryKeyword: string | null,
  ): number | null {
    if (boards.length === 0) return null;

    if (keyword) {
      for (const board of boards) {
        const mappedKeywords = board.keywordMappings.map(
          (m: any) => m.keyword.keyword.toLowerCase(),
        );
        if (mappedKeywords.includes(keyword.toLowerCase())) {
          return Number(board.id);
        }
      }
    }

    if (primaryKeyword) {
      for (const board of boards) {
        if (
          board.name.toLowerCase().includes(primaryKeyword.toLowerCase()) ||
          board.topic?.toLowerCase().includes(primaryKeyword.toLowerCase())
        ) {
          return Number(board.id);
        }
      }
    }

    const targetBoards = boards.filter((b) => b.isPublishingTarget);
    if (targetBoards.length > 0) {
      return Number(targetBoards[0].id);
    }

    return null;
  }

  async getPins(workspaceId: number, campaignId: number, status?: string) {
    const pins = await this.prisma.pin.findMany({
      where: {
        campaignId: BigInt(campaignId),
        campaign: { workspaceId: BigInt(workspaceId) },
        ...(status ? { approvalStatus: status } : {}),
      },
      include: {
        image: { select: { id: true, fileName: true, driveFileId: true, uploadStatus: true } },
        keyword: { select: { keyword: true } },
        board: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return pins.map((p) => ({
      ...this.serializePin(p),
      image: {
        id: Number(p.image.id),
        fileName: p.image.fileName,
        driveFileId: p.image.driveFileId,
        uploadStatus: p.image.uploadStatus,
      },
      keyword: p.keyword?.keyword || null,
      board: p.board ? { id: Number(p.board.id), name: p.board.name } : null,
    }));
  }

  async getPin(workspaceId: number, pinId: number) {
    const pin = await this.prisma.pin.findUnique({
      where: { id: BigInt(pinId) },
      include: {
        campaign: { select: { workspaceId: true, name: true, primaryKeyword: true, destinationUrl: true } },
        image: true,
        keyword: { select: { keyword: true } },
        board: { select: { id: true, name: true } },
      },
    });

    if (!pin || Number(pin.campaign.workspaceId) !== workspaceId) {
      throw new NotFoundException('Pin not found');
    }

    return {
      ...this.serializePin(pin),
      campaignName: pin.campaign.name,
      primaryKeyword: pin.campaign.primaryKeyword,
      image: {
        id: Number(pin.image.id),
        fileName: pin.image.fileName,
        mimeType: pin.image.mimeType,
        driveFileId: pin.image.driveFileId,
        uploadStatus: pin.image.uploadStatus,
      },
      keyword: pin.keyword?.keyword || null,
      board: pin.board ? { id: Number(pin.board.id), name: pin.board.name } : null,
    };
  }

  async updatePin(workspaceId: number, pinId: number, dto: UpdatePinSeoDto) {
    const pin = await this.prisma.pin.findUnique({
      where: { id: BigInt(pinId) },
      include: { campaign: { select: { workspaceId: true } } },
    });

    if (!pin || Number(pin.campaign.workspaceId) !== workspaceId) {
      throw new NotFoundException('Pin not found');
    }

    const data: any = {};
    if (dto.title !== undefined) data.title = dto.title.substring(0, TITLE_MAX);
    if (dto.description !== undefined) data.description = dto.description.substring(0, DESCRIPTION_MAX);
    if (dto.altText !== undefined) data.altText = dto.altText.substring(0, ALT_TEXT_MAX);
    if (dto.destinationUrl !== undefined) data.destinationUrl = dto.destinationUrl;
    if (dto.secondaryKeyword !== undefined) data.secondaryKeyword = dto.secondaryKeyword;
    if (dto.boardId !== undefined) data.boardId = dto.boardId ? BigInt(dto.boardId) : null;

    const updated = await this.prisma.pin.update({
      where: { id: BigInt(pinId) },
      data,
    });

    return this.serializePin(updated);
  }

  async validate(workspaceId: number, campaignId: number) {
    const pins = await this.prisma.pin.findMany({
      where: {
        campaignId: BigInt(campaignId),
        campaign: { workspaceId: BigInt(workspaceId) },
      },
    });

    const issues: { pinId: number; field: string; issue: string }[] = [];

    const titleMap = new Map<string, number[]>();
    const descMap = new Map<string, number[]>();

    for (const pin of pins) {
      const id = Number(pin.id);

      if (!pin.title || pin.title.trim().length === 0) {
        issues.push({ pinId: id, field: 'title', issue: 'Missing title' });
      } else if (pin.title.length > TITLE_MAX) {
        issues.push({ pinId: id, field: 'title', issue: `Title exceeds ${TITLE_MAX} chars (${pin.title.length})` });
      }

      if (!pin.description || pin.description.trim().length === 0) {
        issues.push({ pinId: id, field: 'description', issue: 'Missing description' });
      } else if (pin.description.length > DESCRIPTION_MAX) {
        issues.push({ pinId: id, field: 'description', issue: `Description exceeds ${DESCRIPTION_MAX} chars (${pin.description.length})` });
      }

      if (!pin.altText || pin.altText.trim().length === 0) {
        issues.push({ pinId: id, field: 'altText', issue: 'Missing alt text' });
      }

      if (!pin.destinationUrl || pin.destinationUrl.trim().length === 0) {
        issues.push({ pinId: id, field: 'destinationUrl', issue: 'Missing destination URL' });
      }

      const titleKey = pin.title?.toLowerCase().trim() || '';
      if (titleKey) {
        if (!titleMap.has(titleKey)) titleMap.set(titleKey, []);
        titleMap.get(titleKey)!.push(id);
      }

      const descKey = pin.description?.substring(0, 100).toLowerCase().trim() || '';
      if (descKey) {
        if (!descMap.has(descKey)) descMap.set(descKey, []);
        descMap.get(descKey)!.push(id);
      }

      if (pin.title && pin.secondaryKeyword) {
        const kwLower = pin.secondaryKeyword.toLowerCase();
        const titleLower = pin.title.toLowerCase();
        const kwCount = titleLower.split(kwLower).length - 1;
        if (kwCount > 2) {
          issues.push({ pinId: id, field: 'title', issue: 'Possible keyword stuffing' });
        }
      }
    }

    for (const [title, pinIds] of titleMap) {
      if (pinIds.length > 1) {
        for (const pid of pinIds) {
          issues.push({ pinId: pid, field: 'title', issue: `Duplicate title shared with ${pinIds.length - 1} other pin(s)` });
        }
      }
    }

    for (const [desc, pinIds] of descMap) {
      if (pinIds.length > 1) {
        for (const pid of pinIds) {
          issues.push({ pinId: pid, field: 'description', issue: `Duplicate description start shared with ${pinIds.length - 1} other pin(s)` });
        }
      }
    }

    return {
      totalPins: pins.length,
      issueCount: issues.length,
      valid: issues.length === 0,
      issues,
    };
  }

  async getStats(workspaceId: number, campaignId: number) {
    const where = {
      campaignId: BigInt(campaignId),
      campaign: { workspaceId: BigInt(workspaceId) },
    };

    const [total, pending, approved, rejected, withBoard, withoutAlt] = await Promise.all([
      this.prisma.pin.count({ where }),
      this.prisma.pin.count({ where: { ...where, approvalStatus: 'pending' } }),
      this.prisma.pin.count({ where: { ...where, approvalStatus: 'approved' } }),
      this.prisma.pin.count({ where: { ...where, approvalStatus: 'rejected' } }),
      this.prisma.pin.count({ where: { ...where, boardId: { not: null } } }),
      this.prisma.pin.count({ where: { ...where, altText: null } }),
    ]);

    return { total, pending, approved, rejected, withBoard, withoutAlt };
  }

  private serializePin(pin: any) {
    return {
      id: Number(pin.id),
      campaignId: Number(pin.campaignId),
      imageId: Number(pin.imageId),
      keywordId: pin.keywordId ? Number(pin.keywordId) : null,
      boardId: pin.boardId ? Number(pin.boardId) : null,
      title: pin.title,
      description: pin.description,
      altText: pin.altText,
      destinationUrl: pin.destinationUrl,
      secondaryKeyword: pin.secondaryKeyword,
      approvalStatus: pin.approvalStatus,
      approvedAt: pin.approvedAt?.toISOString() || null,
      createdAt: pin.createdAt.toISOString(),
      updatedAt: pin.updatedAt.toISOString(),
    };
  }
}
