import { Module } from '@nestjs/common';
import { AiProviderService } from './ai-provider.service';
import { GeminiAdapter } from './gemini.adapter';
import { OpenAiAdapter } from './openai.adapter';

@Module({
  providers: [GeminiAdapter, OpenAiAdapter, AiProviderService],
  exports: [AiProviderService],
})
export class AiProviderModule {}
