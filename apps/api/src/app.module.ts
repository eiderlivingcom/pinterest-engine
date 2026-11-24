import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { WorkspaceModule } from './workspace/workspace.module';
import { HealthModule } from './health/health.module';
import { QueueModule } from './queue/queue.module';
import { CampaignModule } from './campaign/campaign.module';

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: new URL(process.env.REDIS_URL || 'redis://localhost:6380').hostname,
        port: parseInt(
          new URL(process.env.REDIS_URL || 'redis://localhost:6380').port || '6379',
          10,
        ),
      },
    }),
    PrismaModule,
    AuthModule,
    WorkspaceModule,
    HealthModule,
    QueueModule,
    CampaignModule,
  ],
})
export class AppModule {}
