import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { SurveysModule } from '../surveys/surveys.module';
import { UploadsModule } from '../uploads/uploads.module';
import { SurveyResultsController } from './survey-results.controller';
import { SurveyResultsService } from './survey-results.service';

@Module({
  imports: [PrismaModule, SurveysModule, UploadsModule],
  controllers: [SurveyResultsController],
  providers: [SurveyResultsService],
})
export class SurveyResultsModule {}
