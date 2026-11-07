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
 *   <UPLOAD_DIR>/surveys/<surveyId>/<uuid><ext>
 * UPLOAD_DIR defaults to ./uploads (relative to where the backend runs).
 */
@Injectable()
export class SurveyFilesService {
  private readonly root: string;

  constructor(config: ConfigService) {
    this.root = resolve(config.get<string>('UPLOAD_DIR') || 'uploads');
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

  private surveyDir(surveyId: string) {
    // Survey ids are cuid()s; refuse anything that could escape the root.
    if (!/^[a-z0-9]+$/i.test(surveyId))
      throw new NotFoundException('Survey not found');
    return join(this.root, 'surveys', surveyId);
  }
}
