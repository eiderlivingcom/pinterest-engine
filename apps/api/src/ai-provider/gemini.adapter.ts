import { Injectable, Logger } from '@nestjs/common';
import {
  AiProviderAdapter,
  AiTextRequest,
  AiTextResponse,
  AiImageRequest,
  AiImageResponse,
} from './ai-provider.interface';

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
    const key = request.apiKey || this.apiKey;
    if (!key) throw new Error('Gemini API key not configured');

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.modelName}:generateContent?key=${key}`;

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

  async generateImage(request: AiImageRequest): Promise<AiImageResponse> {
    const key = request.apiKey || this.apiKey;
    if (!key) throw new Error('Gemini API key not configured');

    const imageModel = request.model || 'imagen-3.0-generate-002';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${imageModel}:predict?key=${key}`;

    const parameters: any = {
      sampleCount: 1,
    };
    if (request.aspectRatio) parameters.aspectRatio = request.aspectRatio;
    if (request.negativePrompt) parameters.negativePrompt = request.negativePrompt;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instances: [{ prompt: request.prompt }],
        parameters,
      }),
      signal: AbortSignal.timeout(120000),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Gemini Image API error ${response.status}: ${err}`);
    }

    const data = await response.json();
    const prediction = data.predictions?.[0];
    if (!prediction?.bytesBase64Encoded) {
      throw new Error('No image returned from Gemini');
    }

    return {
      base64: prediction.bytesBase64Encoded,
      mimeType: prediction.mimeType || 'image/png',
      model: imageModel,
    };
  }
}
