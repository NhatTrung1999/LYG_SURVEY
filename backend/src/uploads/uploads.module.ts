import { Module } from '@nestjs/common';
import { BackgroundsController } from './backgrounds.controller';
import { SurveyFilesService } from './survey-files.service';

@Module({
  controllers: [BackgroundsController],
  providers: [SurveyFilesService],
  exports: [SurveyFilesService],
})
export class UploadsModule {}
