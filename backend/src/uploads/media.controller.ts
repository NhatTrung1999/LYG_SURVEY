import {
  BadRequestException,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { createReadStream } from 'fs';
import { memoryStorage } from 'multer';
import { Public } from '../auth/decorators/public.decorator';
import {
  MAX_MEDIA_VIDEO_BYTES,
  SurveyFilesService,
} from './survey-files.service';

/** Pictures / clips of `image` and `video` blocks: upload (builder) and public serving. */
@Controller()
export class MediaController {
  constructor(private readonly files: SurveyFilesService) {}

  /**
   * multipart/form-data `file`, `?kind=image|video`. Returns the path to store
   * in the field's props.src (relative to the API base URL).
   */
  @Post('media')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      // The larger (video) limit; images are re-checked in saveMedia.
      limits: { fileSize: MAX_MEDIA_VIDEO_BYTES, files: 1 },
    }),
  )
  async upload(
    @Query('kind') kind: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    if (kind !== 'image' && kind !== 'video') {
      throw new BadRequestException('kind must be image or video');
    }
    if (!file) throw new BadRequestException('No file uploaded');
    const fileId = await this.files.saveMedia(kind, file);
    return { url: `/public/media/${fileId}` };
  }

  /** Supports HTTP Range so videos can seek (Safari will not play without it). */
  @Public()
  @Get('public/media/:fileId')
  async serve(
    @Param('fileId') fileId: string,
    @Headers('range') range: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { path, size, mimeType } = await this.files.statMedia(fileId);
    // File names are random UUIDs and never change, so they can be cached hard.
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Accept-Ranges', 'bytes');

    const match = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
    if (match && (match[1] || match[2])) {
      let start: number;
      let end: number;
      if (match[1] === '') {
        // "bytes=-N": the last N bytes
        start = Math.max(size - Number(match[2]), 0);
        end = size - 1;
      } else {
        start = Number(match[1]);
        end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
      }
      if (start >= size || start > end) {
        res.status(416).setHeader('Content-Range', `bytes */${size}`);
        return;
      }
      res
        .status(206)
        .setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
      return new StreamableFile(createReadStream(path, { start, end }), {
        type: mimeType,
        length: end - start + 1,
      });
    }

    return new StreamableFile(createReadStream(path), {
      type: mimeType,
      length: size,
    });
  }
}
