export interface AiTextRequest {
  prompt: string;
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
  apiKey?: string;
}

export interface AiTextResponse {
  text: string;
  model: string;
  tokensUsed?: number;
}

export interface AiImageRequest {
  prompt: string;
  negativePrompt?: string;
  width?: number;
  height?: number;
  aspectRatio?: string;
  quality?: string;
  style?: string;
  model?: string;
  apiKey?: string;
}

export interface AiImageResponse {
  url?: string;
  base64?: string;
  mimeType: string;
  model: string;
  revisedPrompt?: string;
  tokensUsed?: number;
}

export interface AiProviderAdapter {
  readonly provider: string;
  readonly modelName: string;
  generateText(request: AiTextRequest): Promise<AiTextResponse>;
  generateImage?(request: AiImageRequest): Promise<AiImageResponse>;
  isConfigured(): boolean;
}
