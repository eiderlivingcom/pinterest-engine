import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDeviceDto } from './dto/register-device.dto';
import { SyncItemsDto } from './dto/sync-items.dto';

@Injectable()
export class ExtensionService {
  private readonly logger = new Logger(ExtensionService.name);

  constructor(private readonly prisma: PrismaService) {}

  async registerDevice(userId: number, dto: RegisterDeviceDto) {
    const existing = await this.prisma.extensionDevice.findUnique({
      where: { deviceId: dto.deviceId },
    });

    if (existing) {
      if (Number(existing.userId) !== userId) {
        throw new BadRequestException('Device registered to another user');
      }
      const updated = await this.prisma.extensionDevice.update({
        where: { deviceId: dto.deviceId },
        data: {
          lastActiveAt: new Date(),
          deviceName: dto.deviceName ?? undefined,
          browser: dto.browser ?? undefined,
          isActive: true,
        },
      });
      return this.serializeDevice(updated);
    }

    const device = await this.prisma.extensionDevice.create({
      data: {
        userId: BigInt(userId),
        deviceId: dto.deviceId,
        deviceName: dto.deviceName,
        browser: dto.browser,
      },
    });
    return this.serializeDevice(device);
  }

  async getDevices(userId: number) {
    const devices = await this.prisma.extensionDevice.findMany({
      where: { userId: BigInt(userId) },
      orderBy: { lastActiveAt: 'desc' },
      include: { _count: { select: { items: true } } },
    });
    return devices.map((d) => ({
      ...this.serializeDevice(d),
      itemCount: d._count.items,
    }));
  }

  async removeDevice(userId: number, deviceId: string) {
    const device = await this.prisma.extensionDevice.findUnique({
      where: { deviceId },
    });
    if (!device || Number(device.userId) !== userId) {
      throw new NotFoundException('Device not found');
    }

    await this.prisma.extensionDevice.delete({ where: { deviceId } });
  }

  async syncItems(userId: number, workspaceId: number, dto: SyncItemsDto) {
    const device = await this.prisma.extensionDevice.findUnique({
      where: { deviceId: dto.deviceId },
    });
    if (!device || Number(device.userId) !== userId) {
      throw new NotFoundException('Device not found');
    }

    const campaignId = dto.campaignId ? BigInt(dto.campaignId) : null;
    if (campaignId) {
      const campaign = await this.prisma.campaign.findFirst({
        where: { id: campaignId, workspaceId: BigInt(workspaceId), deletedAt: null },
      });
      if (!campaign) throw new NotFoundException('Campaign not found');
    }

    let synced = 0;
    let keywords = 0;
    for (const item of dto.items) {
      try {
        if (item.type === 'keyword') {
          const keyword = String(item.data.keyword || '').trim().slice(0, 500);
          if (!keyword) continue;
          if (campaignId) {
            if (!(await this.addCampaignKeyword(campaignId, keyword))) continue;
            keywords++;
          }
        } else if (item.pinterestUrl) {
          const existing = await this.prisma.extensionCollectedItem.findFirst({
            where: { deviceId: device.id, campaignId, itemType: item.type, pinterestUrl: item.pinterestUrl },
            select: { id: true },
          });
          if (existing) continue;
        }

        await this.prisma.extensionCollectedItem.create({
          data: {
            deviceId: device.id,
            campaignId,
            itemType: item.type,
            rawData: item.data,
            pinterestUrl: item.pinterestUrl,
          },
        });
        synced++;
      } catch (err) {
        this.logger.warn(`Failed to sync item: ${err}`);
      }
    }

    await this.prisma.extensionDevice.update({
      where: { deviceId: dto.deviceId },
      data: { lastActiveAt: new Date() },
    });

    this.logger.log(`Synced ${synced}/${dto.items.length} items from device ${dto.deviceId}`);
    return { synced, keywords, total: dto.items.length };
  }

  async getCollectedItems(userId: number, campaignId?: number) {
    const devices = await this.prisma.extensionDevice.findMany({
      where: { userId: BigInt(userId) },
      select: { id: true },
    });
    const deviceIds = devices.map((d) => d.id);

    if (deviceIds.length === 0) return [];

    const where: any = { deviceId: { in: deviceIds } };
    if (campaignId) where.campaignId = BigInt(campaignId);

    const items = await this.prisma.extensionCollectedItem.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 500,
    });

    return items.map((i) => ({
      id: Number(i.id),
      deviceId: Number(i.deviceId),
      campaignId: i.campaignId ? Number(i.campaignId) : null,
      itemType: i.itemType,
      rawData: i.rawData,
      pinterestUrl: i.pinterestUrl,
      status: i.status,
      createdAt: i.createdAt,
    }));
  }

  async getPublishQueue(workspaceId: number) {
    const items = await this.prisma.publishingQueueItem.findMany({
      where: {
        pin: { campaign: { workspaceId: BigInt(workspaceId) } },
        publishMethod: 'extension',
      },
      include: {
        pin: {
          select: {
            id: true,
            title: true,
            description: true,
            destinationUrl: true,
            altText: true,
            board: { select: { name: true } },
            image: { select: { driveFileId: true } },
          },
        },
      },
      orderBy: [{ scheduledAt: 'asc' }, { createdAt: 'asc' }],
      take: 50,
    });

    return items.map((item) => ({
      id: Number(item.id),
      pinId: Number(item.pinId),
      title: item.pin.title,
      description: item.pin.description,
      destinationUrl: item.pin.destinationUrl,
      imageUrl: item.pin.image?.driveFileId || null,
      boardName: item.pin.board?.name || null,
      status: item.status,
      scheduledAt: item.scheduledAt,
    }));
  }

  async getNextPublishItem(workspaceId: number) {
    const item = await this.prisma.publishingQueueItem.findFirst({
      where: {
        pin: { campaign: { workspaceId: BigInt(workspaceId) } },
        publishMethod: 'extension',
        status: { in: ['queued', 'scheduled'] },
      },
      include: {
        pin: {
          select: {
            id: true,
            title: true,
            description: true,
            destinationUrl: true,
            altText: true,
            board: { select: { name: true } },
            image: { select: { driveFileId: true } },
          },
        },
      },
      orderBy: [{ scheduledAt: 'asc' }, { createdAt: 'asc' }],
    });

    if (!item) return null;

    return {
      id: Number(item.id),
      pinId: Number(item.pinId),
      title: item.pin.title,
      description: item.pin.description,
      destinationUrl: item.pin.destinationUrl,
      imageUrl: item.pin.image?.driveFileId || null,
      boardName: item.pin.board?.name || null,
      altText: item.pin.altText,
      status: item.status,
      scheduledAt: item.scheduledAt,
    };
  }

  async reportPublishResult(
    workspaceId: number,
    report: {
      queueItemId: number;
      success: boolean;
      pinterestPinId?: string;
      publishedUrl?: string;
      error?: string;
    },
  ) {
    const item = await this.prisma.publishingQueueItem.findFirst({
      where: {
        id: BigInt(report.queueItemId),
        pin: { campaign: { workspaceId: BigInt(workspaceId) } },
      },
    });

    if (!item) {
      throw new NotFoundException('Queue item not found');
    }

    if (report.success) {
      await this.prisma.publishingQueueItem.update({
        where: { id: item.id },
        data: {
          status: 'published',
          pinterestPinId: report.pinterestPinId || null,
          publishedUrl: report.publishedUrl || null,
          publishedAt: new Date(),
        },
      });

      await this.prisma.publishingLog.create({
        data: {
          queueId: item.id,
          action: 'extension_publish',
          status: 'success',
          details: { pinterestPinId: report.pinterestPinId, publishedUrl: report.publishedUrl },
        },
      });
    } else {
      const attemptCount = item.attemptCount + 1;
      await this.prisma.publishingQueueItem.update({
        where: { id: item.id },
        data: {
          status: attemptCount >= 3 ? 'failed' : 'queued',
          attemptCount,
          lastError: report.error || 'Extension publish failed',
        },
      });

      await this.prisma.publishingLog.create({
        data: {
          queueId: item.id,
          action: 'extension_publish',
          status: 'failure',
          details: { error: report.error, attempt: attemptCount },
        },
      });
    }

    return { success: true };
  }

  /** Returns true when the keyword is new to the campaign. */
  private async addCampaignKeyword(campaignId: bigint, keyword: string) {
    const normalized = keyword.toLowerCase().replace(/\s+/g, ' ');
    const existing = await this.prisma.campaignKeyword.findUnique({
      where: { campaignId_normalized: { campaignId, normalized } },
    });
    if (existing) {
      await this.prisma.campaignKeyword.update({
        where: { id: existing.id },
        data: { lastSeenAt: new Date() },
      });
      return false;
    }
    await this.prisma.campaignKeyword.create({
      data: { campaignId, keyword, normalized, source: 'extension', isQualified: true },
    });
    return true;
  }

  private serializeDevice(d: any) {
    return {
      id: Number(d.id),
      userId: Number(d.userId),
      deviceId: d.deviceId,
      deviceName: d.deviceName,
      browser: d.browser,
      lastActiveAt: d.lastActiveAt,
      isActive: d.isActive,
      createdAt: d.createdAt,
    };
  }
}
