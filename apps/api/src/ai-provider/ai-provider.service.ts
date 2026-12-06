import { Injectable, Logger } from '@nestjs/common';
import {
  AiProviderAdapter,
  AiTextRequest,
  AiTextResponse,
  AiImageRequest,
  AiImageResponse,
} from './ai-provider.interface';
import { GeminiAdapter } from './gemini.adapter';
import { OpenAiAdapter } from './openai.adapter';
import { PrismaService } from '../prisma/prisma.service';
import { CryptoService } from '../common/crypto.service';

@Injectable()
export class AiProviderService {
  private readonly logger = new Logger(AiProviderService.name);
  private readonly adapters: Map<string, AiProviderAdapter> = new Map();

  constructor(
    private readonly gemini: GeminiAdapter,
    private readonly openai: OpenAiAdapter,
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
  ) {
    this.adapters.set('gemini', gemini);
    this.adapters.set('openai', openai);

    const configured = [gemini, openai].filter((a) => a.isConfigured()).map((a) => a.provider);
    this.logger.log(
      `AI providers with env keys: ${configured.join(', ') || 'none'} (workspace keys resolved at call time)`,
    );
  }

  getAdapter(provider?: string): AiProviderAdapter | null {
    if (provider && this.adapters.has(provider)) {
      return this.adapters.get(provider)!;
    }
    if (this.adapters.has('gemini')) return this.adapters.get('gemini')!;
    if (this.adapters.has('openai')) return this.adapters.get('openai')!;
    return null;
  }

  private async resolveApiKey(provider: string, workspaceId?: number): Promise<string | undefined> {
    if (!workspaceId) return undefined;
    try {
      const setting = await this.prisma.aiProviderSetting.findUnique({
        where: {
          workspaceId_provider: {
            workspaceId: BigInt(workspaceId),
            provider,
          },
        },
      });
      if (setting?.isActive && setting.apiKey) {
        return this.crypto.decrypt(setting.apiKey);
      }
    } catch (e) {
      this.logger.warn(`Failed to resolve workspace key for ${provider}: ${e}`);
    }
    return undefined;
  }

  async generateText(request: AiTextRequest, provider?: string, workspaceId?: number): Promise<AiTextResponse> {
    const adapter = this.getAdapter(provider);
    if (!adapter) throw new Error('No AI provider configured');
    const wsKey = await this.resolveApiKey(adapter.provider, workspaceId);
    if (wsKey) request = { ...request, apiKey: wsKey };
    return adapter.generateText(request);
  }

  async generateImage(request: AiImageRequest, provider?: string, workspaceId?: number): Promise<AiImageResponse> {
    const adapter = this.getAdapter(provider);
    if (!adapter) throw new Error('No AI provider configured');
    if (!adapter.generateImage) throw new Error(`Provider '${adapter.provider}' does not support image generation`);
    const wsKey = await this.resolveApiKey(adapter.provider, workspaceId);
    if (wsKey) request = { ...request, apiKey: wsKey };
    return adapter.generateImage(request);
  }

  getAvailableProviders(): string[] {
    return Array.from(this.adapters.keys());
  }

  hasProvider(): boolean {
    return this.adapters.size > 0;
  }
}
