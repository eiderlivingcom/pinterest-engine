import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CryptoService } from '../common/crypto.service';

@Injectable()
export class ProvidersService {
  constructor(
    private prisma: PrismaService,
    private crypto: CryptoService,
  ) {}

  async getProviders(workspaceId: number) {
    const settings = await this.prisma.aiProviderSetting.findMany({
      where: { workspaceId: BigInt(workspaceId) },
      orderBy: { provider: 'asc' },
    });
    return settings.map((s) => this.serialize(s));
  }

  async upsertProvider(
    workspaceId: number,
    dto: { provider: string; apiKey: string; defaultModel?: string },
  ) {
    const existing = await this.prisma.aiProviderSetting.findUnique({
      where: {
        workspaceId_provider: {
          workspaceId: BigInt(workspaceId),
          provider: dto.provider,
        },
      },
    });

    if (existing) {
      const updated = await this.prisma.aiProviderSetting.update({
        where: { id: existing.id },
        data: {
          apiKey: this.crypto.encrypt(dto.apiKey),
          defaultModel: dto.defaultModel ?? existing.defaultModel,
          isActive: true,
        },
      });
      return this.serialize(updated);
    }

    const created = await this.prisma.aiProviderSetting.create({
      data: {
        workspaceId: BigInt(workspaceId),
        provider: dto.provider,
        apiKey: this.crypto.encrypt(dto.apiKey),
        defaultModel: dto.defaultModel || null,
        isActive: true,
      },
    });
    return this.serialize(created);
  }

  async toggleProvider(workspaceId: number, providerId: number) {
    const setting = await this.prisma.aiProviderSetting.findFirst({
      where: { id: BigInt(providerId), workspaceId: BigInt(workspaceId) },
    });
    if (!setting) throw new NotFoundException('Provider not found');

    const updated = await this.prisma.aiProviderSetting.update({
      where: { id: setting.id },
      data: { isActive: !setting.isActive },
    });
    return this.serialize(updated);
  }

  async deleteProvider(workspaceId: number, providerId: number) {
    const setting = await this.prisma.aiProviderSetting.findFirst({
      where: { id: BigInt(providerId), workspaceId: BigInt(workspaceId) },
    });
    if (!setting) throw new NotFoundException('Provider not found');

    await this.prisma.aiProviderSetting.delete({ where: { id: setting.id } });
    return { success: true };
  }

  private serialize(s: any) {
    return {
      id: Number(s.id),
      workspaceId: Number(s.workspaceId),
      provider: s.provider,
      apiKeyLast4: s.apiKey ? `...${this.crypto.decrypt(s.apiKey).slice(-4)}` : null,
      defaultModel: s.defaultModel,
      isActive: s.isActive,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    };
  }
}
