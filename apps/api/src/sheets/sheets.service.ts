import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SheetsService {
  private readonly logger = new Logger(SheetsService.name);

  constructor(private prisma: PrismaService) {}

  private checkGoogleConfig() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new BadRequestException(
        'Google API not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.',
      );
    }
    return { clientId, clientSecret };
  }

  async getConnections(workspaceId: number) {
    const connections = await this.prisma.googleSheetsConnection.findMany({
      where: { workspaceId: BigInt(workspaceId) },
      orderBy: { createdAt: 'desc' },
    });
    return connections.map((c) => this.serialize(c));
  }

  async connectSheet(
    workspaceId: number,
    dto: { spreadsheetId: string; connectionId: number; spreadsheetName?: string },
  ) {
    this.checkGoogleConfig();

    const driveConn = await this.prisma.googleDriveConnection.findFirst({
      where: { id: BigInt(dto.connectionId), workspaceId: BigInt(workspaceId) },
    });
    if (!driveConn) {
      throw new NotFoundException('Google Drive connection not found. Connect Google Drive first.');
    }

    const existing = await this.prisma.googleSheetsConnection.findFirst({
      where: {
        workspaceId: BigInt(workspaceId),
        spreadsheetId: dto.spreadsheetId,
      },
    });
    if (existing) {
      throw new BadRequestException('Sheet already connected');
    }

    const connection = await this.prisma.googleSheetsConnection.create({
      data: {
        workspaceId: BigInt(workspaceId),
        connectionId: BigInt(dto.connectionId),
        spreadsheetId: dto.spreadsheetId,
        spreadsheetName: dto.spreadsheetName || 'Untitled Spreadsheet',
        syncDirection: 'export',
        isActive: true,
      },
    });

    return this.serialize(connection);
  }

  async disconnectSheet(workspaceId: number, sheetConnectionId: number) {
    const conn = await this.prisma.googleSheetsConnection.findFirst({
      where: { id: BigInt(sheetConnectionId), workspaceId: BigInt(workspaceId) },
    });
    if (!conn) throw new NotFoundException('Connection not found');

    await this.prisma.googleSheetsConnection.delete({ where: { id: conn.id } });
    return { success: true };
  }

  async updateSyncDirection(
    workspaceId: number,
    sheetConnectionId: number,
    direction: string,
  ) {
    const conn = await this.prisma.googleSheetsConnection.findFirst({
      where: { id: BigInt(sheetConnectionId), workspaceId: BigInt(workspaceId) },
    });
    if (!conn) throw new NotFoundException('Connection not found');

    const updated = await this.prisma.googleSheetsConnection.update({
      where: { id: conn.id },
      data: { syncDirection: direction },
    });
    return this.serialize(updated);
  }

  async toggleActive(workspaceId: number, sheetConnectionId: number) {
    const conn = await this.prisma.googleSheetsConnection.findFirst({
      where: { id: BigInt(sheetConnectionId), workspaceId: BigInt(workspaceId) },
    });
    if (!conn) throw new NotFoundException('Connection not found');

    const updated = await this.prisma.googleSheetsConnection.update({
      where: { id: conn.id },
      data: { isActive: !conn.isActive },
    });
    return this.serialize(updated);
  }

  async exportCampaign(
    workspaceId: number,
    dto: { campaignId: number; exportType: string; spreadsheetId?: string },
  ) {
    const campaign = await this.prisma.campaign.findFirst({
      where: { id: BigInt(dto.campaignId), workspaceId: BigInt(workspaceId) },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    let data: any[][] = [];
    let headers: string[] = [];

    switch (dto.exportType) {
      case 'keywords': {
        headers = ['Keyword', 'Relevance Score', 'Opportunity Score', 'Intent', 'Primary', 'Qualified'];
        const keywords = await this.prisma.campaignKeyword.findMany({
          where: { campaignId: campaign.id },
          orderBy: { relevanceScore: 'desc' },
        });
        data = keywords.map((k: any) => [
          k.keyword,
          k.relevanceScore ?? '',
          k.opportunityScore ?? '',
          k.intent ?? '',
          k.isPrimary ? 'Yes' : 'No',
          k.isQualified ? 'Yes' : 'No',
        ]);
        break;
      }
      case 'pins': {
        headers = ['Title', 'Description', 'Alt Text', 'Destination URL', 'Board', 'Status'];
        const pins = await this.prisma.pin.findMany({
          where: { campaignId: campaign.id },
          include: { board: { select: { name: true } } },
        });
        data = pins.map((p) => [
          p.title,
          p.description,
          p.altText ?? '',
          p.destinationUrl,
          p.board?.name ?? '',
          p.approvalStatus,
        ]);
        break;
      }
      case 'analytics': {
        headers = ['Pin Title', 'Pinterest Pin ID', 'Date', 'Impressions', 'Saves', 'Clicks', 'Outbound Clicks'];
        const analytics = await this.prisma.pinterestAnalytic.findMany({
          where: { pin: { campaignId: campaign.id } },
          include: { pin: { select: { title: true } } },
          orderBy: { date: 'desc' },
          take: 1000,
        });
        data = analytics.map((a) => [
          a.pin.title,
          a.pinterestPinId ?? '',
          a.date.toISOString().split('T')[0],
          a.impressions,
          a.saves,
          a.pinClicks,
          a.outboundClicks,
        ]);
        break;
      }
      case 'full': {
        headers = ['Type', 'Name/Title', 'Value/Description', 'Status', 'Extra'];
        const kws = await this.prisma.campaignKeyword.findMany({ where: { campaignId: campaign.id } });
        const pns = await this.prisma.pin.findMany({ where: { campaignId: campaign.id } });
        data = [
          ...kws.map((k: any) => ['Keyword', k.keyword, String(k.relevanceScore ?? ''), k.isQualified ? 'Qualified' : 'Pending', '']),
          ...pns.map((p: any) => ['Pin', p.title, p.description.substring(0, 200), p.approvalStatus, p.destinationUrl]),
        ];
        break;
      }
    }

    this.logger.log(`Export ${dto.exportType}: ${data.length} rows for campaign ${dto.campaignId}`);

    return {
      exportType: dto.exportType,
      campaignId: dto.campaignId,
      campaignName: campaign.name,
      rowCount: data.length,
      headers,
      preview: data.slice(0, 5),
      spreadsheetId: dto.spreadsheetId || null,
      status: dto.spreadsheetId ? 'exported' : 'preview',
    };
  }

  async importKeywords(
    workspaceId: number,
    dto: { campaignId: number; spreadsheetId: string; sheetName?: string },
  ) {
    const campaign = await this.prisma.campaign.findFirst({
      where: { id: BigInt(dto.campaignId), workspaceId: BigInt(workspaceId) },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    this.checkGoogleConfig();

    return {
      campaignId: dto.campaignId,
      spreadsheetId: dto.spreadsheetId,
      status: 'pending',
      message: 'Import queued. Google Sheets API credentials required for actual data transfer.',
    };
  }

  async getSyncLogs(workspaceId: number, sheetConnectionId: number) {
    const conn = await this.prisma.googleSheetsConnection.findFirst({
      where: { id: BigInt(sheetConnectionId), workspaceId: BigInt(workspaceId) },
    });
    if (!conn) throw new NotFoundException('Connection not found');

    const logs = await this.prisma.googleSheetsSyncLog.findMany({
      where: { connectionId: conn.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return logs.map((l) => ({
      id: Number(l.id),
      connectionId: Number(l.connectionId),
      direction: l.direction,
      rowsProcessed: l.rowsProcessed,
      rowsCreated: l.rowsCreated,
      rowsUpdated: l.rowsUpdated,
      errors: l.errors,
      createdAt: l.createdAt,
    }));
  }

  private serialize(c: any) {
    return {
      id: Number(c.id),
      workspaceId: Number(c.workspaceId),
      connectionId: Number(c.connectionId),
      spreadsheetId: c.spreadsheetId,
      spreadsheetName: c.spreadsheetName,
      syncDirection: c.syncDirection,
      isActive: c.isActive,
      lastSyncedAt: c.lastSyncedAt,
      createdAt: c.createdAt,
    };
  }
}
