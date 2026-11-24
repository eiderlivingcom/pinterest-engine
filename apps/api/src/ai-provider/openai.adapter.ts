import { Injectable, Logger } from '@nestjs/common';
import { AiProviderAdapter, AiTextRequest, AiTextResponse } from './ai-provider.interface';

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
    if (!this.apiKey) throw new Error('OpenAI API key not configured');

    const messages: any[] = [];
    if (request.systemPrompt) {
      messages.push({ role: 'system', content: request.systemPrompt });
    }
    messages.push({ role: 'user', content: request.prompt });

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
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
}
