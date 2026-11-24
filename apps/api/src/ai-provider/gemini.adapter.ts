import { Injectable, Logger } from '@nestjs/common';
import { AiProviderAdapter, AiTextRequest, AiTextResponse } from './ai-provider.interface';

@Injectable()
export class GeminiAdapter implements AiProviderAdapter {
  readonly provider = 'gemini';
  readonly modelName = 'gemini-2.0-flash';
  private readonly logger = new Logger(GeminiAdapter.name);
  private readonly apiKey: string | undefined;

  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    if (!this.apiKey) {
      this.logger.warn('GEMINI_API_KEY not set - Gemini adapter disabled');
    }
  }

  isConfigured(): boolean {
    return !!this.apiKey;
  }

  async generateText(request: AiTextRequest): Promise<AiTextResponse> {
    if (!this.apiKey) throw new Error('Gemini API key not configured');

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.modelName}:generateContent?key=${this.apiKey}`;

    const body: any = {
      contents: [{ parts: [{ text: request.prompt }] }],
      generationConfig: {
        maxOutputTokens: request.maxTokens || 2048,
        temperature: request.temperature ?? 0.7,
      },
    };

    if (request.systemPrompt) {
      body.systemInstruction = { parts: [{ text: request.systemPrompt }] };
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Gemini API error ${response.status}: ${err}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const tokensUsed = data.usageMetadata?.totalTokenCount;

    return { text, model: this.modelName, tokensUsed };
  }
}
