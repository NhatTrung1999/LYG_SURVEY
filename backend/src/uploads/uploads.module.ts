import { Module } from '@nestjs/common';
import { BackgroundsController } from './backgrounds.controller';
import { MediaController } from './media.controller';
import { SurveyFilesService } from './survey-files.service';

@Module({
  controllers: [BackgroundsController, MediaController],
  providers: [SurveyFilesService],
  exports: [SurveyFilesService],
})
export class UploadsModule {}
