import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Public } from '../auth/decorators/public.decorator';
import { MAX_UPLOAD_BYTES } from '../uploads/survey-files.service';
import { SubmitResponseDto } from './dto/submit-response.dto';
import { PublicSurveysService } from './public-surveys.service';

/** Shared-link endpoints used by the respondent fill-out page (/s/:id). */
@Public()
@Controller('public/surveys')
export class PublicSurveysController {
  constructor(private readonly publicSurveysService: PublicSurveysService) {}

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.publicSurveysService.findOne(id);
  }

  @Post(':id/responses')
  submit(@Param('id') id: string, @Body() dto: SubmitResponseDto) {
    return this.publicSurveysService.submit(id, dto);
  }

  /** multipart/form-data: `file` (one file) + `fieldId` (the upload field). */
  @Post(':id/files')
  @UseInterceptors(
    // Kept in memory until the survey/field are checked, then written to disk.
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
    }),
  )
  uploadFile(
    @Param('id') id: string,
    @Body('fieldId') fieldId: string | undefined,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.publicSurveysService.uploadFile(id, fieldId, file);
  }
}
