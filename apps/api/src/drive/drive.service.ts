import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CryptoService } from '../common/crypto.service';
import { ConnectDriveDto } from './dto/connect-drive.dto';
import { CreateFolderDto, LinkFolderDto } from './dto/create-folder.dto';

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v2/userinfo';
const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
const SCOPES = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email';

@Injectable()
export class DriveService {
  private readonly logger = new Logger(DriveService.name);

  constructor(
    private prisma: PrismaService,
    private crypto: CryptoService,
  ) {}

  getOAuthUrl(redirectUri: string): string {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      throw new BadRequestException('Google OAuth not configured: GOOGLE_CLIENT_ID missing');
    }

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: SCOPES,
      access_type: 'offline',
      prompt: 'consent',
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async connect(workspaceId: number, dto: ConnectDriveDto) {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new BadRequestException('Google OAuth not configured');
    }

    const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: dto.code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: dto.redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      const err = await tokenResponse.json().catch(() => ({}));
      this.logger.error('Token exchange failed', err);
      throw new BadRequestException(
        err.error_description || 'Failed to exchange authorization code',
      );
    }

    const tokens = await tokenResponse.json();

    const userInfoResponse = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    if (!userInfoResponse.ok) {
      throw new BadRequestException('Failed to fetch Google user info');
    }

    const userInfo = await userInfoResponse.json();

    const existing = await this.prisma.googleDriveConnection.findFirst({
      where: {
        workspaceId: BigInt(workspaceId),
        googleEmail: userInfo.email,
      },
    });

    if (existing) {
      const updated = await this.prisma.googleDriveConnection.update({
        where: { id: existing.id },
        data: {
          accessToken: this.crypto.encrypt(tokens.access_token),
          refreshToken: tokens.refresh_token ? this.crypto.encrypt(tokens.refresh_token) : existing.refreshToken,
          tokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000),
          scopes: SCOPES,
          isActive: true,
        },
      });
      return this.serializeConnection(updated);
    }

    if (!tokens.refresh_token) {
      throw new BadRequestException(
        'No refresh token received. Please revoke access and try again.',
      );
    }

    const connection = await this.prisma.googleDriveConnection.create({
      data: {
        workspaceId: BigInt(workspaceId),
        googleEmail: userInfo.email,
        accessToken: this.crypto.encrypt(tokens.access_token),
        refreshToken: this.crypto.encrypt(tokens.refresh_token),
        tokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        scopes: SCOPES,
        isActive: true,
      },
    });

    return this.serializeConnection(connection);
  }

  async getConnections(workspaceId: number) {
    const connections = await this.prisma.googleDriveConnection.findMany({
      where: { workspaceId: BigInt(workspaceId) },
      include: { _count: { select: { folders: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return connections.map((c) => ({
      ...this.serializeConnection(c),
      folderCount: c._count.folders,
    }));
  }

  async disconnect(workspaceId: number, connectionId: number) {
    const conn = await this.findConnection(workspaceId, connectionId);

    await this.prisma.googleDriveConnection.update({
      where: { id: conn.id },
      data: { isActive: false },
    });

    return { id: connectionId, status: 'disconnected' };
  }

  async reconnect(workspaceId: number, connectionId: number) {
    const conn = await this.findConnection(workspaceId, connectionId);

    await this.refreshAccessToken(conn);

    await this.prisma.googleDriveConnection.update({
      where: { id: conn.id },
      data: { isActive: true },
    });

    return this.serializeConnection(
      await this.prisma.googleDriveConnection.findUnique({ where: { id: conn.id } }),
    );
  }

  async createFolder(workspaceId: number, connectionId: number, dto: CreateFolderDto) {
    const conn = await this.getActiveConnection(workspaceId, connectionId);
    const accessToken = await this.getValidToken(conn);

    const metadata: Record<string, any> = {
      name: dto.folderName,
      mimeType: 'application/vnd.google-apps.folder',
    };

    if (dto.parentFolderId) {
      metadata.parents = [dto.parentFolderId];
    }

    const response = await fetch(DRIVE_FILES_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metadata),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new BadRequestException(err.error?.message || 'Failed to create Drive folder');
    }

    const folder = await response.json();

    const record = await this.prisma.googleDriveFolder.create({
      data: {
        connectionId: conn.id,
        campaignId: dto.campaignId ? BigInt(dto.campaignId) : null,
        driveFolderId: folder.id,
        folderName: dto.folderName,
        folderPath: dto.parentFolderId ? `/${dto.parentFolderId}/${folder.id}` : `/${folder.id}`,
        purpose: dto.purpose,
      },
    });

    return this.serializeFolder(record);
  }

  async linkFolder(workspaceId: number, connectionId: number, dto: LinkFolderDto) {
    const conn = await this.getActiveConnection(workspaceId, connectionId);

    const existing = await this.prisma.googleDriveFolder.findFirst({
      where: { connectionId: conn.id, driveFolderId: dto.driveFolderId },
    });

    if (existing) {
      throw new BadRequestException('Folder already linked');
    }

    const record = await this.prisma.googleDriveFolder.create({
      data: {
        connectionId: conn.id,
        campaignId: dto.campaignId ? BigInt(dto.campaignId) : null,
        driveFolderId: dto.driveFolderId,
        folderName: dto.folderName,
        folderPath: dto.folderPath || null,
        purpose: dto.purpose,
      },
    });

    return this.serializeFolder(record);
  }

  async getFolders(workspaceId: number, connectionId: number, campaignId?: number) {
    const conn = await this.findConnection(workspaceId, connectionId);

    const folders = await this.prisma.googleDriveFolder.findMany({
      where: {
        connectionId: conn.id,
        ...(campaignId ? { campaignId: BigInt(campaignId) } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    return folders.map((f) => this.serializeFolder(f));
  }

  async removeFolder(workspaceId: number, connectionId: number, folderId: number) {
    const conn = await this.findConnection(workspaceId, connectionId);

    const folder = await this.prisma.googleDriveFolder.findFirst({
      where: { id: BigInt(folderId), connectionId: conn.id },
    });

    if (!folder) throw new NotFoundException('Folder not found');

    await this.prisma.googleDriveFolder.delete({ where: { id: folder.id } });

    return { id: folderId, status: 'removed' };
  }

  async browseDriveFolder(workspaceId: number, connectionId: number, folderId?: string) {
    const conn = await this.getActiveConnection(workspaceId, connectionId);
    const accessToken = await this.getValidToken(conn);

    const parentId = folderId || 'root';
    const query = `'${parentId}' in parents and trashed = false`;

    const response = await fetch(
      `${DRIVE_FILES_URL}?q=${encodeURIComponent(query)}&fields=files(id,name,mimeType,size,createdTime)&orderBy=folder,name&pageSize=100`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new BadRequestException(err.error?.message || 'Failed to browse Drive');
    }

    const data = await response.json();

    return (data.files || []).map((f: any) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      isFolder: f.mimeType === 'application/vnd.google-apps.folder',
      size: f.size ? Number(f.size) : null,
      createdTime: f.createdTime,
    }));
  }

  async uploadImage(workspaceId: number, imageId: number, targetFolderId?: string) {
    const image = await this.prisma.generatedImage.findUnique({
      where: { id: BigInt(imageId) },
      include: {
        campaign: { select: { workspaceId: true } },
        job: { select: { inputParams: true } },
      },
    });

    if (!image || Number(image.campaign.workspaceId) !== workspaceId) {
      throw new NotFoundException('Image not found');
    }

    if (image.driveFileId) {
      return {
        imageId: Number(image.id),
        driveFileId: image.driveFileId,
        status: 'already_uploaded',
      };
    }

    const conn = await this.prisma.googleDriveConnection.findFirst({
      where: { workspaceId: BigInt(workspaceId), isActive: true },
    });

    if (!conn) {
      throw new BadRequestException('No active Google Drive connection');
    }

    let folderId = targetFolderId;
    if (!folderId) {
      const campaignFolder = await this.prisma.googleDriveFolder.findFirst({
        where: {
          connectionId: conn.id,
          campaignId: image.campaignId,
          purpose: 'campaign_images',
        },
      });
      folderId = campaignFolder?.driveFolderId || undefined;
    }

    const accessToken = await this.getValidToken(conn);

    const metadata: Record<string, any> = {
      name: image.fileName,
      mimeType: image.mimeType,
    };

    if (folderId) {
      metadata.parents = [folderId];
    }

    const boundary = '---pinterest-engine-upload';
    const body =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: ${image.mimeType}\r\n\r\n` +
      `[placeholder: image binary data would go here]\r\n` +
      `--${boundary}--`;

    const response = await fetch(
      `${DRIVE_UPLOAD_URL}?uploadType=multipart&fields=id,name,size,webViewLink`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body,
      },
    );

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));

      await this.prisma.generatedImage.update({
        where: { id: image.id },
        data: { uploadStatus: 'failed' },
      });

      throw new BadRequestException(err.error?.message || 'Upload to Drive failed');
    }

    const driveFile = await response.json();

    await this.prisma.generatedImage.update({
      where: { id: image.id },
      data: {
        driveFileId: driveFile.id,
        driveFolderId: folderId || null,
        uploadStatus: 'uploaded',
        fileSize: driveFile.size ? BigInt(driveFile.size) : null,
      },
    });

    return {
      imageId: Number(image.id),
      driveFileId: driveFile.id,
      fileName: driveFile.name,
      webViewLink: driveFile.webViewLink || null,
      status: 'uploaded',
    };
  }

  async batchUpload(workspaceId: number, campaignId: number, targetFolderId?: string) {
    const images = await this.prisma.generatedImage.findMany({
      where: {
        campaignId: BigInt(campaignId),
        campaign: { workspaceId: BigInt(workspaceId) },
        driveFileId: null,
        isAvailable: true,
      },
    });

    if (images.length === 0) {
      return { uploaded: 0, failed: 0, skipped: 0, results: [] };
    }

    const results: { imageId: number; status: string; driveFileId?: string; error?: string }[] = [];
    let uploaded = 0;
    let failed = 0;

    for (const image of images) {
      try {
        const result = await this.uploadImage(workspaceId, Number(image.id), targetFolderId);
        results.push({ imageId: Number(image.id), status: result.status, driveFileId: result.driveFileId });
        if (result.status === 'uploaded') uploaded++;
      } catch (err: any) {
        results.push({ imageId: Number(image.id), status: 'failed', error: err.message });
        failed++;
      }
    }

    return { uploaded, failed, skipped: images.length - uploaded - failed, results };
  }

  async getImageDriveStatus(workspaceId: number, campaignId: number) {
    const images = await this.prisma.generatedImage.findMany({
      where: {
        campaignId: BigInt(campaignId),
        campaign: { workspaceId: BigInt(workspaceId) },
      },
      select: {
        id: true,
        fileName: true,
        driveFileId: true,
        driveFolderId: true,
        uploadStatus: true,
        isAvailable: true,
      },
    });

    const total = images.length;
    const uploaded = images.filter((i) => i.uploadStatus === 'uploaded').length;
    const pending = images.filter((i) => i.uploadStatus === 'pending').length;
    const failedCount = images.filter((i) => i.uploadStatus === 'failed').length;

    return {
      total,
      uploaded,
      pending,
      failed: failedCount,
      images: images.map((i) => ({
        id: Number(i.id),
        fileName: i.fileName,
        driveFileId: i.driveFileId,
        uploadStatus: i.uploadStatus,
        isAvailable: i.isAvailable,
      })),
    };
  }

  async downloadFile(workspaceId: number, driveFileId: string) {
    const conn = await this.prisma.googleDriveConnection.findFirst({
      where: { workspaceId: BigInt(workspaceId), isActive: true },
    });

    if (!conn) throw new BadRequestException('No active Google Drive connection');

    const accessToken = await this.getValidToken(conn);

    const response = await fetch(
      `${DRIVE_FILES_URL}/${driveFileId}?alt=media`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );

    if (!response.ok) {
      throw new BadRequestException('Failed to download file from Drive');
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    const metaResponse = await fetch(
      `${DRIVE_FILES_URL}/${driveFileId}?fields=name,mimeType,size`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );

    const meta = metaResponse.ok ? await metaResponse.json() : {};

    return {
      buffer,
      fileName: meta.name || 'unknown',
      mimeType: meta.mimeType || 'application/octet-stream',
      size: meta.size ? Number(meta.size) : buffer.length,
    };
  }

  private async findConnection(workspaceId: number, connectionId: number) {
    const conn = await this.prisma.googleDriveConnection.findFirst({
      where: { id: BigInt(connectionId), workspaceId: BigInt(workspaceId) },
    });

    if (!conn) throw new NotFoundException('Drive connection not found');
    return conn;
  }

  private async getActiveConnection(workspaceId: number, connectionId: number) {
    const conn = await this.findConnection(workspaceId, connectionId);
    if (!conn.isActive) {
      throw new BadRequestException('Drive connection is not active');
    }
    return conn;
  }

  private async getValidToken(conn: any): Promise<string> {
    if (conn.tokenExpiresAt > new Date()) {
      return this.crypto.decrypt(conn.accessToken);
    }
    return this.refreshAccessToken(conn);
  }

  private async refreshAccessToken(conn: any): Promise<string> {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new BadRequestException('Google OAuth not configured');
    }

    const response = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: this.crypto.decrypt(conn.refreshToken),
        grant_type: 'refresh_token',
      }),
    });

    if (!response.ok) {
      this.logger.error('Token refresh failed');
      throw new BadRequestException('Failed to refresh Google access token. Please reconnect.');
    }

    const tokens = await response.json();

    await this.prisma.googleDriveConnection.update({
      where: { id: conn.id },
      data: {
        accessToken: this.crypto.encrypt(tokens.access_token),
        tokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000),
      },
    });

    return tokens.access_token;
  }

  private serializeConnection(conn: any) {
    return {
      id: Number(conn.id),
      workspaceId: Number(conn.workspaceId),
      googleEmail: conn.googleEmail,
      isActive: conn.isActive,
      tokenExpiresAt: conn.tokenExpiresAt?.toISOString() || null,
      scopes: conn.scopes,
      createdAt: conn.createdAt.toISOString(),
      updatedAt: conn.updatedAt.toISOString(),
    };
  }

  private serializeFolder(folder: any) {
    return {
      id: Number(folder.id),
      connectionId: Number(folder.connectionId),
      campaignId: folder.campaignId ? Number(folder.campaignId) : null,
      driveFolderId: folder.driveFolderId,
      folderName: folder.folderName,
      folderPath: folder.folderPath,
      purpose: folder.purpose,
      createdAt: folder.createdAt.toISOString(),
    };
  }
}
