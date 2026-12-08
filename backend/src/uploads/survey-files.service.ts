import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { createReadStream } from 'fs';
import { mkdir, rm, stat, writeFile } from 'fs/promises';
import { extname, join, resolve } from 'path';

/** Metadata of one uploaded file, as stored in SurveyAnswer.value (JSON array). */
export interface UploadedFileMeta {
  /** Name on disk: `<uuid><ext>` inside the survey's folder. */
  fileId: string;
  /** Original file name from the respondent's device. */
  name: string;
  size: number;
  mimeType: string;
}

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
export const MAX_FILES_PER_FIELD = 10;

// Executables / scripts that should never land on the server.
const BLOCKED_EXTENSIONS = new Set([
  '.exe',
  '.msi',
  '.bat',
  '.cmd',
  '.com',
  '.scr',
  '.pif',
  '.cpl',
  '.dll',
  '.sys',
  '.ps1',
  '.psm1',
  '.vbs',
  '.vbe',
  '.js',
  '.jse',
  '.wsf',
  '.wsh',
  '.hta',
  '.jar',
  '.sh',
  '.php',
  '.asp',
  '.aspx',
  '.jsp',
  '.html',
  '.htm',
  '.svg',
  '.reg',
  '.lnk',
]);

export const MAX_BACKGROUND_BYTES = 5 * 1024 * 1024;

const IMAGE_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

/** Image / video blocks shown in a form (field types `image` and `video`). */
export const MAX_MEDIA_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_MEDIA_VIDEO_BYTES = 50 * 1024 * 1024;
export type MediaKind = 'image' | 'video';

const VIDEO_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
};

const MEDIA_TYPES: Record<string, string> = { ...IMAGE_TYPES, ...VIDEO_TYPES };

/** Recognises MP4 / MOV / WebM by their first bytes. */
function detectVideoExtension(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    return buf.subarray(8, 12).toString('ascii') === 'qt  ' ? '.mov' : '.mp4';
  }
  if (buf.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])))
    return '.webm';
  return null;
}

/** Recognises an image by its first bytes (not by the name the client sent). */
function detectImageExtension(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
  if (
    buf
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return '.png';
  if (buf.subarray(0, 4).toString('ascii') === 'GIF8') return '.gif';
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  )
    return '.webp';
  return null;
}

const FILE_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\.[a-z0-9]{1,10})?$/;

/**
 * Stores respondents' uploads in a folder on this server:
 *   <SURVEY_FILES_DIR>/<surveyId>/<uuid><ext>   (default <UPLOAD_DIR>/surveys)
 * UPLOAD_DIR defaults to ./uploads (relative to where the backend runs).
 */
@Injectable()
export class SurveyFilesService {
  private readonly root: string;
  /** Respondents' files, one sub-folder per survey (SURVEY_FILES_DIR). */
  private readonly filesDir: string;
  /** Where image / video blocks are stored (MEDIA_IMAGE_DIR / MEDIA_VIDEO_DIR). */
  private readonly mediaDirs: Record<MediaKind, string>;

  constructor(config: ConfigService) {
    this.root = resolve(config.get<string>('UPLOAD_DIR') || 'uploads');
    this.filesDir = resolve(
      config.get<string>('SURVEY_FILES_DIR') || join(this.root, 'surveys'),
    );
    this.mediaDirs = {
      image: resolve(
        config.get<string>('MEDIA_IMAGE_DIR') || join(this.root, 'media'),
      ),
      video: resolve(
        config.get<string>('MEDIA_VIDEO_DIR') || join(this.root, 'media'),
      ),
    };
  }

  async save(
    surveyId: string,
    file: Express.Multer.File,
  ): Promise<UploadedFileMeta> {
    // Multer decodes the multipart filename as latin1; browsers send UTF-8.
    const name = Buffer.from(file.originalname, 'latin1').toString('utf8');
    const ext = extname(name).toLowerCase();
    if (BLOCKED_EXTENSIONS.has(ext)) {
      throw new BadRequestException(`File type ${ext} is not allowed`);
    }
    const safeExt = /^\.[a-z0-9]{1,10}$/.test(ext) ? ext : '';
    const fileId = `${randomUUID()}${safeExt}`;

    const dir = this.surveyDir(surveyId);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, fileId), file.buffer);

    return { fileId, name, size: file.size, mimeType: file.mimetype };
  }

  /** True when `fileId` is a well-formed id of a file stored for this survey. */
  async exists(surveyId: string, fileId: string): Promise<boolean> {
    if (!FILE_ID_PATTERN.test(fileId)) return false;
    try {
      return (await stat(join(this.surveyDir(surveyId), fileId))).isFile();
    } catch {
      return false;
    }
  }

  async open(surveyId: string, fileId: string) {
    if (!(await this.exists(surveyId, fileId))) {
      throw new NotFoundException('File not found');
    }
    return createReadStream(join(this.surveyDir(surveyId), fileId));
  }

  /** Deletes one stored file (ignores ids that are malformed or already gone). */
  async remove(surveyId: string, fileId: string) {
    if (!FILE_ID_PATTERN.test(fileId)) return;
    await rm(join(this.surveyDir(surveyId), fileId), { force: true });
  }

  /** Deletes every file of a survey (used when the survey itself is deleted). */
  async removeSurvey(surveyId: string) {
    await rm(this.surveyDir(surveyId), { recursive: true, force: true });
  }

  /**
   * Stores a form background image: <UPLOAD_DIR>/backgrounds/<uuid><ext>.
   * Unlike respondents' files these are served publicly (the fill-out page
   * shows them), so only real images are accepted — checked by content too.
   */
  async saveBackground(file: Express.Multer.File): Promise<string> {
    const ext = detectImageExtension(file.buffer);
    if (!ext) {
      throw new BadRequestException(
        'Only JPG, PNG, WEBP or GIF images are allowed',
      );
    }
    const fileId = `${randomUUID()}${ext}`;
    const dir = join(this.root, 'backgrounds');
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, fileId), file.buffer);
    return fileId;
  }

  async openBackground(fileId: string) {
    const ext = extname(fileId).toLowerCase();
    const path = join(this.root, 'backgrounds', fileId);
    if (!FILE_ID_PATTERN.test(fileId) || !IMAGE_TYPES[ext]) {
      throw new NotFoundException('File not found');
    }
    try {
      if (!(await stat(path)).isFile()) throw new Error();
    } catch {
      throw new NotFoundException('File not found');
    }
    return { stream: createReadStream(path), mimeType: IMAGE_TYPES[ext] };
  }

  /**
   * Stores the picture / clip of an image or video block as <uuid><ext> in
   * MEDIA_IMAGE_DIR / MEDIA_VIDEO_DIR (default <UPLOAD_DIR>/media).
   * Served publicly like backgrounds, so the
   * type is checked by content, never by the name or MIME the client sent.
   */
  async saveMedia(kind: MediaKind, file: Express.Multer.File): Promise<string> {
    const ext =
      kind === 'image'
        ? detectImageExtension(file.buffer)
        : detectVideoExtension(file.buffer);
    if (!ext) {
      throw new BadRequestException(
        kind === 'image'
          ? 'Only JPG, PNG, WEBP or GIF images are allowed'
          : 'Only MP4, WEBM or MOV videos are allowed',
      );
    }
    const max =
      kind === 'image' ? MAX_MEDIA_IMAGE_BYTES : MAX_MEDIA_VIDEO_BYTES;
    if (file.size > max) {
      throw new BadRequestException(
        `File is too large (max ${max / 1024 / 1024}MB)`,
      );
    }
    const fileId = `${randomUUID()}${ext}`;
    const dir = this.mediaDirs[kind];
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, fileId), file.buffer);
    return fileId;
  }

  /** Path, size and type of a stored media file (for range requests). */
  async statMedia(fileId: string) {
    const ext = extname(fileId).toLowerCase();
    if (!FILE_ID_PATTERN.test(fileId) || !MEDIA_TYPES[ext]) {
      throw new NotFoundException('File not found');
    }
    // The extension says which folder it was saved in.
    const kind: MediaKind = IMAGE_TYPES[ext] ? 'image' : 'video';
    const path = join(this.mediaDirs[kind], fileId);
    try {
      const info = await stat(path);
      if (!info.isFile()) throw new Error();
      return { path, size: info.size, mimeType: MEDIA_TYPES[ext] };
    } catch {
      throw new NotFoundException('File not found');
    }
  }

  private surveyDir(surveyId: string) {
    // Survey ids are cuid()s; refuse anything that could escape the root.
    if (!/^[a-z0-9]+$/i.test(surveyId))
      throw new NotFoundException('Survey not found');
    return join(this.filesDir, surveyId);
  }
}
