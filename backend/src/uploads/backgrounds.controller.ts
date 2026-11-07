import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Param,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Public } from '../auth/decorators/public.decorator';
import {
  MAX_BACKGROUND_BYTES,
  SurveyFilesService,
} from './survey-files.service';

/** Form background images: upload (logged-in builder) and public serving. */
@Controller()
export class BackgroundsController {
  constructor(private readonly files: SurveyFilesService) {}

  /**
   * multipart/form-data `file`. Returns the path to store in
   * Survey.backgroundImageUrl (relative to the API base URL).
   */
  @Post('backgrounds')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_BACKGROUND_BYTES, files: 1 },
    }),
  )
  async upload(@UploadedFile() file: Express.Multer.File | undefined) {
    if (!file) throw new BadRequestException('No file uploaded');
    const fileId = await this.files.saveBackground(file);
    return { url: `/public/backgrounds/${fileId}` };
  }

  @Public()
  @Get('public/backgrounds/:fileId')
  // File names are random UUIDs and never change, so they can be cached hard.
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  @Header('X-Content-Type-Options', 'nosniff')
  async serve(@Param('fileId') fileId: string) {
    const { stream, mimeType } = await this.files.openBackground(fileId);
    return new StreamableFile(stream, { type: mimeType });
  }
}
