import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { SeoModule } from '../seo/seo.module';
import { PinManagementService } from './pin-management.service';
import { PinManagementController } from './pin-management.controller';

@Module({
  imports: [PrismaModule, SeoModule],
  controllers: [PinManagementController],
  providers: [PinManagementService],
  exports: [PinManagementService],
})
export class PinManagementModule {}
