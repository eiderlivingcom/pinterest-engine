import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SeoService } from '../seo/seo.service';
import {
  BulkApprovalDto,
  BulkBoardAssignDto,
  BulkScheduleDto,
} from './dto/pin-management.dto';

@Injectable()
export class PinManagementService {
  private readonly logger = new Logger(PinManagementService.name);

  constructor(
    private prisma: PrismaService,
    private seoService: SeoService,
  ) {}

  async getPinGallery(
    workspaceId: number,
    campaignId: number,
    filters: {
      status?: string;
      boardId?: number;
      keyword?: string;
      sort?: string;
      order?: string;
    },
  ) {
    const where: any = {
      campaignId: BigInt(campaignId),
      campaign: { workspaceId: BigInt(workspaceId) },
    };

    if (filters.status) where.approvalStatus = filters.status;
    if (filters.boardId) where.boardId = BigInt(filters.boardId);
    if (filters.keyword) {
      where.OR = [
        { title: { contains: filters.keyword } },
        { description: { contains: filters.keyword } },
        { secondaryKeyword: { contains: filters.keyword } },
      ];
    }

    const orderField = filters.sort || 'createdAt';
    const orderDir = filters.order === 'asc' ? 'asc' : 'desc';

    const allowedSorts: Record<string, string> = {
      createdAt: 'createdAt',
      title: 'title',
      approvalStatus: 'approvalStatus',
      updatedAt: 'updatedAt',
    };
    const sortKey = allowedSorts[orderField] || 'createdAt';

    const pins = await this.prisma.pin.findMany({
      where,
      include: {
        image: {
          select: {
            id: true,
            fileName: true,
            mimeType: true,
            driveFileId: true,
            uploadStatus: true,
            width: true,
            height: true,
          },
        },
        keyword: { select: { keyword: true } },
        board: { select: { id: true, name: true } },
      },
      orderBy: { [sortKey]: orderDir },
    });

    return pins.map((p) => ({
      id: Number(p.id),
      campaignId: Number(p.campaignId),
      imageId: Number(p.imageId),
      title: p.title,
      description: p.description,
      altText: p.altText,
      destinationUrl: p.destinationUrl,
      secondaryKeyword: p.secondaryKeyword,
      approvalStatus: p.approvalStatus,
      approvedAt: p.approvedAt?.toISOString() || null,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      image: {
        id: Number(p.image.id),
        fileName: p.image.fileName,
        mimeType: p.image.mimeType,
        driveFileId: p.image.driveFileId,
        uploadStatus: p.image.uploadStatus,
        width: p.image.width,
        height: p.image.height,
      },
      keyword: p.keyword?.keyword || null,
      board: p.board ? { id: Number(p.board.id), name: p.board.name } : null,
    }));
  }

  async approveReject(workspaceId: number, pinId: number, action: string) {
    const pin = await this.findPinOrThrow(workspaceId, pinId);

    const data: any = { approvalStatus: action };
    if (action === 'approved') {
      data.approvedAt = new Date();
    } else {
      data.approvedAt = null;
    }

    const updated = await this.prisma.pin.update({
      where: { id: BigInt(pinId) },
      data,
    });

    return this.serializePin(updated);
  }

  async bulkApproval(workspaceId: number, dto: BulkApprovalDto) {
    await this.verifyPinsOwnership(workspaceId, dto.pinIds);

    const data: any = { approvalStatus: dto.action };
    if (dto.action === 'approved') {
      data.approvedAt = new Date();
    } else {
      data.approvedAt = null;
    }

    const result = await this.prisma.pin.updateMany({
      where: { id: { in: dto.pinIds.map((id) => BigInt(id)) } },
      data,
    });

    return { updated: result.count, action: dto.action };
  }

  async bulkBoardAssign(workspaceId: number, dto: BulkBoardAssignDto) {
    await this.verifyPinsOwnership(workspaceId, dto.pinIds);

    const board = await this.prisma.pinterestBoard.findFirst({
      where: { id: BigInt(dto.boardId), workspaceId: BigInt(workspaceId) },
    });
    if (!board) throw new NotFoundException('Board not found');

    const result = await this.prisma.pin.updateMany({
      where: { id: { in: dto.pinIds.map((id) => BigInt(id)) } },
      data: { boardId: BigInt(dto.boardId) },
    });

    return { updated: result.count, boardId: dto.boardId, boardName: board.name };
  }

  async bulkSchedule(workspaceId: number, dto: BulkScheduleDto) {
    await this.verifyPinsOwnership(workspaceId, dto.pinIds);

    const unapproved = await this.prisma.pin.count({
      where: {
        id: { in: dto.pinIds.map((id) => BigInt(id)) },
        approvalStatus: { not: 'approved' },
      },
    });

    if (unapproved > 0) {
      throw new BadRequestException(
        `${unapproved} pin(s) are not approved. Only approved pins can be scheduled.`,
      );
    }

    const scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : null;
    const queued: any[] = [];

    for (const pinId of dto.pinIds) {
      const existing = await this.prisma.publishingQueueItem.findFirst({
        where: {
          pinId: BigInt(pinId),
          status: { in: ['queued', 'scheduled'] },
        },
      });

      if (existing) continue;

      const pin = await this.prisma.pin.findUnique({
        where: { id: BigInt(pinId) },
        select: { campaign: { select: { pinterestAccountId: true } } },
      });

      const accountId = pin?.campaign.pinterestAccountId;
      if (!accountId) continue;

      const item = await this.prisma.publishingQueueItem.create({
        data: {
          pinId: BigInt(pinId),
          accountId: BigInt(accountId),
          scheduledAt,
          publishMethod: 'api',
          status: scheduledAt ? 'scheduled' : 'queued',
        },
      });

      queued.push({
        id: Number(item.id),
        pinId: Number(item.pinId),
        status: item.status,
        scheduledAt: item.scheduledAt?.toISOString() || null,
      });
    }

    return {
      queued: queued.length,
      skipped: dto.pinIds.length - queued.length,
      items: queued,
    };
  }

  async regenerateSeo(
    workspaceId: number,
    pinId: number,
    providerOverride?: string,
  ) {
    const pin = await this.prisma.pin.findUnique({
      where: { id: BigInt(pinId) },
      include: {
        campaign: {
          select: {
            id: true,
            workspaceId: true,
            primaryKeyword: true,
            destinationUrl: true,
          },
        },
      },
    });

    if (!pin || Number(pin.campaign.workspaceId) !== workspaceId) {
      throw new NotFoundException('Pin not found');
    }

    await this.prisma.pin.delete({ where: { id: BigInt(pinId) } });

    const result = await this.seoService.processBatch(
      workspaceId,
      Number(pin.campaign.id),
      [Number(pin.imageId)],
      providerOverride,
      pin.campaign.destinationUrl,
      pin.campaign.primaryKeyword,
    );

    if (result.created > 0) {
      return { regenerated: true, pin: result.pins[0] };
    }

    throw new BadRequestException('SEO regeneration failed');
  }

  async getBoards(workspaceId: number) {
    const boards = await this.prisma.pinterestBoard.findMany({
      where: { workspaceId: BigInt(workspaceId) },
      orderBy: { name: 'asc' },
    });

    return boards.map((b) => ({
      id: Number(b.id),
      name: b.name,
      description: b.description,
      boardType: b.boardType,
      topic: b.topic,
      isPublishingTarget: b.isPublishingTarget,
      pinCount: b.pinCount,
    }));
  }

  async getDashboardStats(workspaceId: number, campaignId: number) {
    const where = {
      campaignId: BigInt(campaignId),
      campaign: { workspaceId: BigInt(workspaceId) },
    };

    const [
      total,
      pending,
      approved,
      rejected,
      withBoard,
      withoutBoard,
      withoutAlt,
      scheduled,
      published,
    ] = await Promise.all([
      this.prisma.pin.count({ where }),
      this.prisma.pin.count({ where: { ...where, approvalStatus: 'pending' } }),
      this.prisma.pin.count({ where: { ...where, approvalStatus: 'approved' } }),
      this.prisma.pin.count({ where: { ...where, approvalStatus: 'rejected' } }),
      this.prisma.pin.count({ where: { ...where, boardId: { not: null } } }),
      this.prisma.pin.count({ where: { ...where, boardId: null } }),
      this.prisma.pin.count({ where: { ...where, altText: null } }),
      this.prisma.publishingQueueItem.count({
        where: {
          pin: { campaignId: BigInt(campaignId), campaign: { workspaceId: BigInt(workspaceId) } },
          status: { in: ['queued', 'scheduled'] },
        },
      }),
      this.prisma.publishingQueueItem.count({
        where: {
          pin: { campaignId: BigInt(campaignId), campaign: { workspaceId: BigInt(workspaceId) } },
          status: 'published',
        },
      }),
    ]);

    return {
      total,
      pending,
      approved,
      rejected,
      withBoard,
      withoutBoard,
      withoutAlt,
      scheduled,
      published,
      readyToPublish: approved - scheduled - published,
    };
  }

  private async findPinOrThrow(workspaceId: number, pinId: number) {
    const pin = await this.prisma.pin.findUnique({
      where: { id: BigInt(pinId) },
      include: { campaign: { select: { workspaceId: true } } },
    });

    if (!pin || Number(pin.campaign.workspaceId) !== workspaceId) {
      throw new NotFoundException('Pin not found');
    }

    return pin;
  }

  private async verifyPinsOwnership(workspaceId: number, pinIds: number[]) {
    const count = await this.prisma.pin.count({
      where: {
        id: { in: pinIds.map((id) => BigInt(id)) },
        campaign: { workspaceId: BigInt(workspaceId) },
      },
    });

    if (count !== pinIds.length) {
      throw new BadRequestException('Some pins not found or not in your workspace');
    }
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
