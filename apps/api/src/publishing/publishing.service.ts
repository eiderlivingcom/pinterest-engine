import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { CryptoService } from '../common/crypto.service';
import {
  ConnectPinterestDto,
  SchedulePinDto,
  BulkScheduleDto,
  UpdateScheduleDto,
} from './dto/publishing.dto';

const PINTEREST_API_URL = 'https://api.pinterest.com/v5';

@Injectable()
export class PublishingService {
  private readonly logger = new Logger(PublishingService.name);

  constructor(
    private prisma: PrismaService,
    private crypto: CryptoService,
    @InjectQueue('publishing') private publishingQueue: Queue,
  ) {}

  // ─── Pinterest OAuth ───

  getOAuthUrl(redirectUri: string) {
    const clientId = process.env.PINTEREST_APP_ID;
    if (!clientId) {
      throw new BadRequestException(
        'Pinterest API not configured. Set PINTEREST_APP_ID and PINTEREST_APP_SECRET.',
      );
    }

    const scopes = 'boards:read,boards:write,pins:read,pins:write,user_accounts:read';
    const url = `https://www.pinterest.com/oauth/?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scopes}&state=pinterest_connect`;

    return { url };
  }

  async connectAccount(workspaceId: number, dto: ConnectPinterestDto) {
    const clientId = process.env.PINTEREST_APP_ID;
    const clientSecret = process.env.PINTEREST_APP_SECRET;

    if (!clientId || !clientSecret) {
      throw new BadRequestException('Pinterest API credentials not configured');
    }

    const tokenResponse = await fetch('https://api.pinterest.com/v5/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: dto.code,
        redirect_uri: dto.redirectUri,
      }),
    });

    if (!tokenResponse.ok) {
      const err = await tokenResponse.text();
      this.logger.error(`Pinterest token exchange failed: ${err}`);
      throw new BadRequestException('Failed to exchange Pinterest auth code');
    }

    const tokens = await tokenResponse.json();

    const userResponse = await fetch(`${PINTEREST_API_URL}/user_account`, {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    if (!userResponse.ok) {
      throw new BadRequestException('Failed to fetch Pinterest user info');
    }

    const user = await userResponse.json();

    let account = await this.prisma.pinterestAccount.findFirst({
      where: {
        workspaceId: BigInt(workspaceId),
        pinterestUserId: user.username || user.id,
      },
    });

    if (account) {
      account = await this.prisma.pinterestAccount.update({
        where: { id: account.id },
        data: {
          username: user.username || '',
          displayName: user.business_name || user.username || '',
          profileImage: user.profile_image || null,
          isActive: true,
        },
      });

      await this.prisma.pinterestToken.create({
        data: {
          accountId: account.id,
          accessToken: this.crypto.encrypt(tokens.access_token),
          refreshToken: tokens.refresh_token ? this.crypto.encrypt(tokens.refresh_token) : null,
          tokenType: tokens.token_type || 'bearer',
          scopes: tokens.scope || '',
          expiresAt: tokens.expires_in
            ? new Date(Date.now() + tokens.expires_in * 1000)
            : null,
        },
      });
    } else {
      account = await this.prisma.pinterestAccount.create({
        data: {
          workspaceId: BigInt(workspaceId),
          pinterestUserId: user.username || user.id,
          username: user.username || '',
          displayName: user.business_name || user.username || '',
          profileImage: user.profile_image || null,
          isActive: true,
          tokens: {
            create: {
              accessToken: this.crypto.encrypt(tokens.access_token),
              refreshToken: tokens.refresh_token ? this.crypto.encrypt(tokens.refresh_token) : null,
              tokenType: tokens.token_type || 'bearer',
              scopes: tokens.scope || '',
              expiresAt: tokens.expires_in
                ? new Date(Date.now() + tokens.expires_in * 1000)
                : null,
            },
          },
        },
      });
    }

    return this.serializeAccount(account);
  }

  async getAccounts(workspaceId: number) {
    const accounts = await this.prisma.pinterestAccount.findMany({
      where: { workspaceId: BigInt(workspaceId) },
      include: {
        _count: { select: { boards: true, publishingQueue: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return accounts.map((a) => ({
      ...this.serializeAccount(a),
      boardCount: a._count.boards,
      queuedPins: a._count.publishingQueue,
    }));
  }

  async disconnectAccount(workspaceId: number, accountId: number) {
    const account = await this.findAccountOrThrow(workspaceId, accountId);

    await this.prisma.pinterestAccount.update({
      where: { id: account.id },
      data: { isActive: false },
    });

    return { message: 'Account disconnected' };
  }

  async reconnectAccount(workspaceId: number, accountId: number) {
    const account = await this.findAccountOrThrow(workspaceId, accountId);

    await this.prisma.pinterestAccount.update({
      where: { id: account.id },
      data: { isActive: true },
    });

    return { message: 'Account reconnected' };
  }

  // ─── Board Sync ───

  async syncBoards(workspaceId: number, accountId: number) {
    const account = await this.findAccountOrThrow(workspaceId, accountId);
    const token = await this.getActiveToken(Number(account.id));

    if (!token) {
      throw new BadRequestException('No valid Pinterest token. Please reconnect.');
    }

    const response = await fetch(`${PINTEREST_API_URL}/boards`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      const err = await response.text();
      this.logger.error(`Pinterest board sync failed: ${err}`);
      throw new BadRequestException('Failed to fetch boards from Pinterest');
    }

    const data = await response.json();
    const boards = data.items || [];
    const synced: any[] = [];

    for (const board of boards) {
      const existing = await this.prisma.pinterestBoard.findFirst({
        where: {
          workspaceId: BigInt(workspaceId),
          pinterestBoardId: board.id,
        },
      });

      if (existing) {
        const updated = await this.prisma.pinterestBoard.update({
          where: { id: existing.id },
          data: {
            name: board.name,
            description: board.description || null,
            url: board.board_pins_modified_at ? `https://pinterest.com/board/${board.id}` : null,
            pinCount: board.pin_count || null,
            lastSyncedAt: new Date(),
          },
        });
        synced.push(this.serializeBoard(updated));
      } else {
        const created = await this.prisma.pinterestBoard.create({
          data: {
            workspaceId: BigInt(workspaceId),
            accountId: account.id,
            pinterestBoardId: board.id,
            name: board.name,
            description: board.description || null,
            boardType: 'owned',
            pinCount: board.pin_count || null,
            lastSyncedAt: new Date(),
          },
        });
        synced.push(this.serializeBoard(created));
      }
    }

    return { synced: synced.length, boards: synced };
  }

  async getBoards(workspaceId: number, accountId?: number) {
    const where: any = { workspaceId: BigInt(workspaceId) };
    if (accountId) where.accountId = BigInt(accountId);

    const boards = await this.prisma.pinterestBoard.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return boards.map((b) => this.serializeBoard(b));
  }

  async togglePublishingTarget(workspaceId: number, boardId: number) {
    const board = await this.prisma.pinterestBoard.findFirst({
      where: { id: BigInt(boardId), workspaceId: BigInt(workspaceId) },
    });
    if (!board) throw new NotFoundException('Board not found');

    const updated = await this.prisma.pinterestBoard.update({
      where: { id: BigInt(boardId) },
      data: { isPublishingTarget: !board.isPublishingTarget },
    });

    return this.serializeBoard(updated);
  }

  // ─── Publishing Queue ───

  async schedulePin(workspaceId: number, dto: SchedulePinDto) {
    const pin = await this.prisma.pin.findUnique({
      where: { id: BigInt(dto.pinId) },
      include: { campaign: { select: { workspaceId: true, pinterestAccountId: true } } },
    });

    if (!pin || Number(pin.campaign.workspaceId) !== workspaceId) {
      throw new NotFoundException('Pin not found');
    }

    if (pin.approvalStatus !== 'approved') {
      throw new BadRequestException('Only approved pins can be scheduled');
    }

    const accountId = pin.campaign.pinterestAccountId;
    if (!accountId) {
      throw new BadRequestException('Campaign has no Pinterest account assigned');
    }

    const existing = await this.prisma.publishingQueueItem.findFirst({
      where: { pinId: BigInt(dto.pinId), status: { in: ['queued', 'scheduled', 'publishing'] } },
    });
    if (existing) {
      throw new BadRequestException('Pin is already in the publishing queue');
    }

    const scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : null;

    const item = await this.prisma.publishingQueueItem.create({
      data: {
        pinId: BigInt(dto.pinId),
        accountId: BigInt(accountId),
        scheduledAt,
        publishMethod: dto.publishMethod || 'api',
        status: scheduledAt ? 'scheduled' : 'queued',
      },
    });

    await this.createLog(Number(item.id), 'scheduled', 'queued', { scheduledAt });

    return this.serializeQueueItem(item);
  }

  async bulkSchedule(workspaceId: number, dto: BulkScheduleDto) {
    const interval = dto.intervalMinutes || 30;
    let startTime = dto.scheduledAt ? new Date(dto.scheduledAt) : new Date();
    const queued: any[] = [];
    const skipped: number[] = [];

    for (const pinId of dto.pinIds) {
      try {
        const item = await this.schedulePin(workspaceId, {
          pinId,
          scheduledAt: startTime.toISOString(),
        });
        queued.push(item);
        startTime = new Date(startTime.getTime() + interval * 60 * 1000);
      } catch {
        skipped.push(pinId);
      }
    }

    return { queued: queued.length, skipped: skipped.length, items: queued };
  }

  async getQueue(workspaceId: number, status?: string) {
    const where: any = {
      account: {
        workspace: { id: BigInt(workspaceId) },
      },
    };
    if (status) where.status = status;

    const items = await this.prisma.publishingQueueItem.findMany({
      where,
      include: {
        pin: {
          select: {
            id: true,
            title: true,
            description: true,
            destinationUrl: true,
            approvalStatus: true,
            image: { select: { fileName: true } },
            board: { select: { id: true, name: true } },
          },
        },
        account: { select: { id: true, username: true, displayName: true } },
      },
      orderBy: [{ scheduledAt: 'asc' }, { createdAt: 'asc' }],
    });

    return items.map((item) => ({
      ...this.serializeQueueItem(item),
      pin: {
        id: Number(item.pin.id),
        title: item.pin.title,
        description: item.pin.description?.substring(0, 100),
        destinationUrl: item.pin.destinationUrl,
        image: item.pin.image.fileName,
        board: item.pin.board ? { id: Number(item.pin.board.id), name: item.pin.board.name } : null,
      },
      account: {
        id: Number(item.account.id),
        username: item.account.username,
        displayName: item.account.displayName,
      },
    }));
  }

  async cancelQueueItem(workspaceId: number, queueItemId: number) {
    const item = await this.prisma.publishingQueueItem.findUnique({
      where: { id: BigInt(queueItemId) },
      include: { account: { select: { workspaceId: true } } },
    });

    if (!item || Number(item.account.workspaceId) !== workspaceId) {
      throw new NotFoundException('Queue item not found');
    }

    if (!['queued', 'scheduled'].includes(item.status)) {
      throw new BadRequestException('Can only cancel queued or scheduled items');
    }

    const updated = await this.prisma.publishingQueueItem.update({
      where: { id: BigInt(queueItemId) },
      data: { status: 'cancelled' },
    });

    await this.createLog(queueItemId, 'cancelled', 'cancelled');

    return this.serializeQueueItem(updated);
  }

  async retryQueueItem(workspaceId: number, queueItemId: number) {
    const item = await this.prisma.publishingQueueItem.findUnique({
      where: { id: BigInt(queueItemId) },
      include: { account: { select: { workspaceId: true } } },
    });

    if (!item || Number(item.account.workspaceId) !== workspaceId) {
      throw new NotFoundException('Queue item not found');
    }

    if (item.status !== 'failed') {
      throw new BadRequestException('Can only retry failed items');
    }

    const updated = await this.prisma.publishingQueueItem.update({
      where: { id: BigInt(queueItemId) },
      data: { status: 'queued', lastError: null },
    });

    await this.createLog(queueItemId, 'retry', 'queued');

    return this.serializeQueueItem(updated);
  }

  // ─── Publishing Worker Logic ───

  async processPublishingJob(queueItemId: number) {
    const item = await this.prisma.publishingQueueItem.findUnique({
      where: { id: BigInt(queueItemId) },
      include: {
        pin: {
          include: {
            image: true,
            board: true,
          },
        },
        account: { include: { tokens: { orderBy: { createdAt: 'desc' }, take: 1 } } },
      },
    });

    if (!item) throw new Error('Queue item not found');

    await this.prisma.publishingQueueItem.update({
      where: { id: item.id },
      data: { status: 'publishing', attemptCount: item.attemptCount + 1 },
    });

    await this.createLog(Number(item.id), 'publishing_start', 'publishing', {
      attempt: item.attemptCount + 1,
    });

    const encToken = item.account.tokens[0]?.accessToken;
    if (!encToken) {
      await this.failQueueItem(Number(item.id), 'No valid Pinterest token');
      return;
    }
    const token = this.crypto.decrypt(encToken);

    const boardId = item.pin.board?.pinterestBoardId;
    if (!boardId) {
      await this.failQueueItem(Number(item.id), 'Pin has no board with Pinterest board ID');
      return;
    }

    const pinData: any = {
      title: item.pin.title,
      description: item.pin.description,
      board_id: boardId,
      link: item.pin.destinationUrl || undefined,
      alt_text: item.pin.altText || undefined,
    };

    if (item.pin.image.driveFileId) {
      pinData.media_source = {
        source_type: 'image_url',
        url: `https://drive.google.com/uc?export=download&id=${item.pin.image.driveFileId}`,
      };
    }

    try {
      const response = await fetch(`${PINTEREST_API_URL}/pins`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(pinData),
      });

      if (!response.ok) {
        const err = await response.text();
        throw new Error(`Pinterest API error: ${err}`);
      }

      const result = await response.json();

      await this.prisma.publishingQueueItem.update({
        where: { id: item.id },
        data: {
          status: 'published',
          pinterestPinId: result.id,
          publishedUrl: `https://www.pinterest.com/pin/${result.id}/`,
          publishedAt: new Date(),
        },
      });

      await this.createLog(Number(item.id), 'published', 'published', {
        pinterestPinId: result.id,
      });
    } catch (err: any) {
      await this.failQueueItem(Number(item.id), err.message);
    }
  }

  private async failQueueItem(queueItemId: number, error: string) {
    const item = await this.prisma.publishingQueueItem.findUnique({
      where: { id: BigInt(queueItemId) },
    });

    const maxAttempts = 3;
    const isFinal = (item?.attemptCount || 0) >= maxAttempts;

    await this.prisma.publishingQueueItem.update({
      where: { id: BigInt(queueItemId) },
      data: {
        status: isFinal ? 'failed' : 'queued',
        lastError: error,
      },
    });

    await this.createLog(queueItemId, isFinal ? 'failed' : 'retry_scheduled', isFinal ? 'failed' : 'queued', {
      error,
      attempt: item?.attemptCount || 0,
    });

    if (!isFinal) {
      const delay = Math.pow(2, item?.attemptCount || 1) * 60 * 1000;
      await this.publishingQueue.add('publish-pin', { queueItemId }, {
        delay,
        attempts: 1,
      });
    }
  }

  // ─── Schedule Config ───

  async getScheduleConfig(workspaceId: number, accountId: number) {
    const schedule = await this.prisma.publishingSchedule.findFirst({
      where: {
        workspaceId: BigInt(workspaceId),
        accountId: BigInt(accountId),
      },
    });

    if (!schedule) {
      return {
        id: null,
        timezone: 'UTC',
        maxPinsPerDay: 25,
        minIntervalMinutes: 30,
        preferredHours: [9, 10, 11, 14, 15, 16, 19, 20],
        activeDays: [1, 2, 3, 4, 5],
        isActive: false,
      };
    }

    return this.serializeSchedule(schedule);
  }

  async updateScheduleConfig(workspaceId: number, accountId: number, dto: UpdateScheduleDto) {
    await this.findAccountOrThrow(workspaceId, accountId);

    const existing = await this.prisma.publishingSchedule.findFirst({
      where: { workspaceId: BigInt(workspaceId), accountId: BigInt(accountId) },
    });

    const data: any = {};
    if (dto.timezone !== undefined) data.timezone = dto.timezone;
    if (dto.maxPinsPerDay !== undefined) data.maxPinsPerDay = dto.maxPinsPerDay;
    if (dto.minIntervalMinutes !== undefined) data.minIntervalMinutes = dto.minIntervalMinutes;
    if (dto.preferredHours !== undefined) data.preferredHours = dto.preferredHours;
    if (dto.activeDays !== undefined) data.activeDays = dto.activeDays;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    if (existing) {
      const updated = await this.prisma.publishingSchedule.update({
        where: { id: existing.id },
        data,
      });
      return this.serializeSchedule(updated);
    }

    const created = await this.prisma.publishingSchedule.create({
      data: {
        workspaceId: BigInt(workspaceId),
        accountId: BigInt(accountId),
        timezone: dto.timezone || 'UTC',
        maxPinsPerDay: dto.maxPinsPerDay || 25,
        minIntervalMinutes: dto.minIntervalMinutes || 30,
        preferredHours: dto.preferredHours || [9, 10, 11, 14, 15, 16, 19, 20],
        activeDays: dto.activeDays || [1, 2, 3, 4, 5],
        isActive: dto.isActive ?? true,
      },
    });

    return this.serializeSchedule(created);
  }

  // ─── Stats & Logs ───

  async getPublishingStats(workspaceId: number) {
    const baseWhere = {
      account: { workspace: { id: BigInt(workspaceId) } },
    };

    const [total, queued, scheduled, publishing, published, failed, cancelled] =
      await Promise.all([
        this.prisma.publishingQueueItem.count({ where: baseWhere }),
        this.prisma.publishingQueueItem.count({ where: { ...baseWhere, status: 'queued' } }),
        this.prisma.publishingQueueItem.count({ where: { ...baseWhere, status: 'scheduled' } }),
        this.prisma.publishingQueueItem.count({ where: { ...baseWhere, status: 'publishing' } }),
        this.prisma.publishingQueueItem.count({ where: { ...baseWhere, status: 'published' } }),
        this.prisma.publishingQueueItem.count({ where: { ...baseWhere, status: 'failed' } }),
        this.prisma.publishingQueueItem.count({ where: { ...baseWhere, status: 'cancelled' } }),
      ]);

    return { total, queued, scheduled, publishing, published, failed, cancelled };
  }

  async getQueueLogs(workspaceId: number, queueItemId: number) {
    const item = await this.prisma.publishingQueueItem.findUnique({
      where: { id: BigInt(queueItemId) },
      include: { account: { select: { workspaceId: true } } },
    });

    if (!item || Number(item.account.workspaceId) !== workspaceId) {
      throw new NotFoundException('Queue item not found');
    }

    const logs = await this.prisma.publishingLog.findMany({
      where: { queueId: BigInt(queueItemId) },
      orderBy: { createdAt: 'desc' },
    });

    return logs.map((l) => ({
      id: Number(l.id),
      action: l.action,
      status: l.status,
      details: l.details,
      createdAt: l.createdAt.toISOString(),
    }));
  }

  async getCalendarItems(workspaceId: number, startDate: string, endDate: string) {
    const items = await this.prisma.publishingQueueItem.findMany({
      where: {
        account: { workspace: { id: BigInt(workspaceId) } },
        scheduledAt: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
        status: { in: ['scheduled', 'queued', 'published'] },
      },
      include: {
        pin: {
          select: { title: true, board: { select: { name: true } } },
        },
        account: { select: { username: true } },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    return items.map((item) => ({
      id: Number(item.id),
      pinId: Number(item.pinId),
      title: item.pin.title,
      board: item.pin.board?.name || null,
      account: item.account.username,
      scheduledAt: item.scheduledAt?.toISOString() || null,
      status: item.status,
      publishedUrl: item.publishedUrl,
    }));
  }

  // ─── Helpers ───

  private async findAccountOrThrow(workspaceId: number, accountId: number) {
    const account = await this.prisma.pinterestAccount.findFirst({
      where: { id: BigInt(accountId), workspaceId: BigInt(workspaceId) },
    });
    if (!account) throw new NotFoundException('Pinterest account not found');
    return account;
  }

  private async getActiveToken(accountId: number): Promise<string | null> {
    const token = await this.prisma.pinterestToken.findFirst({
      where: { accountId: BigInt(accountId) },
      orderBy: { createdAt: 'desc' },
    });
    if (!token) return null;

    if (token.expiresAt && token.expiresAt < new Date()) {
      const refreshed = await this.refreshToken(token);
      return refreshed;
    }

    return this.crypto.decrypt(token.accessToken);
  }

  private async refreshToken(token: any): Promise<string | null> {
    const clientId = process.env.PINTEREST_APP_ID;
    const clientSecret = process.env.PINTEREST_APP_SECRET;

    if (!clientId || !clientSecret || !token.refreshToken) return null;
    const decryptedRefresh = this.crypto.decrypt(token.refreshToken);

    try {
      const response = await fetch('https://api.pinterest.com/v5/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
        },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: decryptedRefresh,
        }),
      });

      if (!response.ok) return null;

      const data = await response.json();

      await this.prisma.pinterestToken.update({
        where: { id: token.id },
        data: {
          accessToken: this.crypto.encrypt(data.access_token),
          refreshToken: data.refresh_token ? this.crypto.encrypt(data.refresh_token) : token.refreshToken,
          expiresAt: data.expires_in
            ? new Date(Date.now() + data.expires_in * 1000)
            : null,
        },
      });

      return data.access_token;
    } catch {
      return null;
    }
  }

  private async createLog(queueId: number, action: string, status: string, details?: any) {
    await this.prisma.publishingLog.create({
      data: {
        queueId: BigInt(queueId),
        action,
        status,
        details: details || undefined,
      },
    });
  }

  private serializeAccount(account: any) {
    return {
      id: Number(account.id),
      workspaceId: Number(account.workspaceId),
      pinterestUserId: account.pinterestUserId,
      username: account.username,
      displayName: account.displayName,
      profileImage: account.profileImage,
      isActive: account.isActive,
      createdAt: account.createdAt.toISOString(),
      updatedAt: account.updatedAt.toISOString(),
    };
  }

  private serializeBoard(board: any) {
    return {
      id: Number(board.id),
      workspaceId: Number(board.workspaceId),
      accountId: board.accountId ? Number(board.accountId) : null,
      pinterestBoardId: board.pinterestBoardId,
      name: board.name,
      description: board.description,
      url: board.url,
      boardType: board.boardType,
      topic: board.topic,
      pinCount: board.pinCount,
      relevanceScore: board.relevanceScore ? Number(board.relevanceScore) : null,
      isPublishingTarget: board.isPublishingTarget,
      lastSyncedAt: board.lastSyncedAt?.toISOString() || null,
    };
  }

  private serializeQueueItem(item: any) {
    return {
      id: Number(item.id),
      pinId: Number(item.pinId),
      accountId: Number(item.accountId),
      scheduledAt: item.scheduledAt?.toISOString() || null,
      publishMethod: item.publishMethod,
      status: item.status,
      pinterestPinId: item.pinterestPinId,
      publishedUrl: item.publishedUrl,
      attemptCount: item.attemptCount,
      lastError: item.lastError,
      publishedAt: item.publishedAt?.toISOString() || null,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    };
  }

  private serializeSchedule(schedule: any) {
    return {
      id: Number(schedule.id),
      timezone: schedule.timezone,
      maxPinsPerDay: schedule.maxPinsPerDay,
      minIntervalMinutes: schedule.minIntervalMinutes,
      preferredHours: schedule.preferredHours,
      activeDays: schedule.activeDays,
      isActive: schedule.isActive,
    };
  }
}
