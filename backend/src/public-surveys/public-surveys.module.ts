import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { UploadsModule } from '../uploads/uploads.module';
import { PublicSurveysController } from './public-surveys.controller';
import { PublicSurveysService } from './public-surveys.service';

@Module({
  imports: [PrismaModule, UploadsModule],
  controllers: [PublicSurveysController],
  providers: [PublicSurveysService],
})
export class PublicSurveysModule {}
