export interface AiTextRequest {
  prompt: string;
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface AiTextResponse {
  text: string;
  model: string;
  tokensUsed?: number;
}

export interface AiImageRequest {
  prompt: string;
  width?: number;
  height?: number;
  style?: string;
}

export interface AiImageResponse {
  url?: string;
  base64?: string;
  model: string;
}

export interface AiProviderAdapter {
  readonly provider: string;
  readonly modelName: string;
  generateText(request: AiTextRequest): Promise<AiTextResponse>;
  generateImage?(request: AiImageRequest): Promise<AiImageResponse>;
  isConfigured(): boolean;
}
