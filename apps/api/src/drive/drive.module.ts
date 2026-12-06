import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { DriveService } from './drive.service';
import { DriveController } from './drive.controller';

@Module({
  imports: [PrismaModule],
  controllers: [DriveController],
  providers: [DriveService],
  exports: [DriveService],
})
export class DriveModule {}
