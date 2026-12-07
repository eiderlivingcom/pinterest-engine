import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { WorkspaceModule } from './workspace/workspace.module';
import { HealthModule } from './health/health.module';
import { QueueModule } from './queue/queue.module';
import { CampaignModule } from './campaign/campaign.module';
import { ResearchModule } from './research/research.module';
import { AiProviderModule } from './ai-provider/ai-provider.module';
import { ExtensionModule } from './extension/extension.module';
import { PromptModule } from './prompt/prompt.module';
import { GenerationModule } from './generation/generation.module';
import { DriveModule } from './drive/drive.module';
import { SeoModule } from './seo/seo.module';
import { PinManagementModule } from './pin-management/pin-management.module';
import { PublishingModule } from './publishing/publishing.module';
import { SheetsModule } from './sheets/sheets.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { ProvidersModule } from './providers/providers.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10),
    }]),
    BullModule.forRoot({
      connection: (() => {
        const url = new URL(process.env.REDIS_URL || 'redis://localhost:6380');
        return {
          host: url.hostname,
          port: parseInt(url.port || '6379', 10),
          ...(url.username && { username: decodeURIComponent(url.username) }),
          ...(url.password && { password: decodeURIComponent(url.password) }),
          maxRetriesPerRequest: null,
          enableOfflineQueue: false,
          lazyConnect: true,
          retryStrategy(times: number) {
            if (times > 3) return null;
            return Math.min(times * 1000, 10000);
          },
        };
      })(),
    }),
    PrismaModule,
    AuthModule,
    WorkspaceModule,
    HealthModule,
    QueueModule,
    CampaignModule,
    ResearchModule,
    AiProviderModule,
    ExtensionModule,
    PromptModule,
    GenerationModule,
    DriveModule,
    SeoModule,
    PinManagementModule,
    PublishingModule,
    SheetsModule,
    AnalyticsModule,
    ProvidersModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
