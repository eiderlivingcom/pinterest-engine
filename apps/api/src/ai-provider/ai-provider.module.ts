import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CryptoService } from '../common/crypto.service';
import { AiProviderService } from './ai-provider.service';
import { GeminiAdapter } from './gemini.adapter';
import { OpenAiAdapter } from './openai.adapter';

@Module({
  imports: [PrismaModule],
  providers: [CryptoService, GeminiAdapter, OpenAiAdapter, AiProviderService],
  exports: [AiProviderService],
})
export class AiProviderModule {}
