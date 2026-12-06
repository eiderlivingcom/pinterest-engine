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

@Injectable()
export class AiProviderService {
  private readonly logger = new Logger(AiProviderService.name);
  private readonly adapters: Map<string, AiProviderAdapter> = new Map();

  constructor(
    private readonly gemini: GeminiAdapter,
    private readonly openai: OpenAiAdapter,
  ) {
    if (gemini.isConfigured()) this.adapters.set('gemini', gemini);
    if (openai.isConfigured()) this.adapters.set('openai', openai);

    this.logger.log(
      `AI providers available: ${Array.from(this.adapters.keys()).join(', ') || 'none'}`,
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

  async generateText(request: AiTextRequest, provider?: string): Promise<AiTextResponse> {
    const adapter = this.getAdapter(provider);
    if (!adapter) throw new Error('No AI provider configured');
    return adapter.generateText(request);
  }

  async generateImage(request: AiImageRequest, provider?: string): Promise<AiImageResponse> {
    const adapter = this.getAdapter(provider);
    if (!adapter) throw new Error('No AI provider configured');
    if (!adapter.generateImage) throw new Error(`Provider '${adapter.provider}' does not support image generation`);
    return adapter.generateImage(request);
  }

  getAvailableProviders(): string[] {
    return Array.from(this.adapters.keys());
  }

  hasProvider(): boolean {
    return this.adapters.size > 0;
  }
}
