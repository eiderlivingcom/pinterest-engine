import { Injectable, Logger } from '@nestjs/common';
import {
  AiProviderAdapter,
  AiTextRequest,
  AiTextResponse,
  AiImageRequest,
  AiImageResponse,
} from './ai-provider.interface';

@Injectable()
export class OpenAiAdapter implements AiProviderAdapter {
  readonly provider = 'openai';
  readonly modelName = 'gpt-4o-mini';
  private readonly logger = new Logger(OpenAiAdapter.name);
  private readonly apiKey: string | undefined;

  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY;
    if (!this.apiKey) {
      this.logger.warn('OPENAI_API_KEY not set - OpenAI adapter disabled');
    }
  }

  isConfigured(): boolean {
    return !!this.apiKey;
  }

  async generateText(request: AiTextRequest): Promise<AiTextResponse> {
    const key = request.apiKey || this.apiKey;
    if (!key) throw new Error('OpenAI API key not configured');

    const messages: any[] = [];
    if (request.systemPrompt) {
      messages.push({ role: 'system', content: request.systemPrompt });
    }
    messages.push({ role: 'user', content: request.prompt });

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: this.modelName,
        messages,
        max_tokens: request.maxTokens || 2048,
        temperature: request.temperature ?? 0.7,
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI API error ${response.status}: ${err}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || '';
    const tokensUsed = data.usage?.total_tokens;

    return { text, model: this.modelName, tokensUsed };
  }

  async generateImage(request: AiImageRequest): Promise<AiImageResponse> {
    const key = request.apiKey || this.apiKey;
    if (!key) throw new Error('OpenAI API key not configured');

    const imageModel = request.model || 'gpt-image-1';
    const body: any = {
      model: imageModel,
      prompt: request.prompt,
      n: 1,
    };

    if (request.quality) body.quality = request.quality;
    if (request.width && request.height) body.size = `${request.width}x${request.height}`;

    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120000),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI Image API error ${response.status}: ${err}`);
    }

    const data = await response.json();
    const img = data.data?.[0];
    if (!img) throw new Error('No image returned from OpenAI');

    return {
      url: img.url,
      base64: img.b64_json,
      mimeType: 'image/png',
      model: imageModel,
      revisedPrompt: img.revised_prompt,
      tokensUsed: data.usage?.total_tokens,
    };
  }
}
