import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CryptoService } from '../common/crypto.service';
import { DriveService } from './drive.service';
import { DriveController } from './drive.controller';

@Module({
  imports: [PrismaModule],
  controllers: [DriveController],
  providers: [CryptoService, DriveService],
  exports: [DriveService],
})
export class DriveModule {}
