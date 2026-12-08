import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { VarChar } from 'mssql';
import { JwtPayload } from '../auth/types/jwt-payload.interface';
import { HrisService } from '../hris/hris.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  MAX_FILES_PER_FIELD,
  SurveyFilesService,
  type UploadedFileMeta,
} from '../uploads/survey-files.service';
import { SubmitResponseDto } from './dto/submit-response.dto';

/** Field types that only display content — they never take an answer. */
const DISPLAY_ONLY_TYPES = new Set([
  'heading',
  'paragraph',
  'image',
  'video',
  'divider',
  'pageBreak',
]);

const parseJson = (v: string | null): unknown => (v ? JSON.parse(v) : null);

function isEmptyAnswer(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

/**
 * Endpoints for respondents opening a shared survey link — no login needed.
 * Only exposes what the fill-out page needs, never owner / collaborator info.
 */
@Injectable()
export class PublicSurveysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly files: SurveyFilesService,
    private readonly hris: HrisService,
  ) {}

  async findOne(id: string) {
    const survey = await this.prisma.survey.findUnique({
      where: { id },
      include: {
        fields: { where: { disabled: false }, orderBy: { order: 'asc' } },
      },
    });
    this.assertOpen(survey);

    return {
      id: survey.id,
      title: survey.title,
      layout: survey.layout,
      backgroundImageUrl: survey.backgroundImageUrl,
      transparent: survey.transparent,
      whoFillOut: survey.whoFillOut,
      surveyorInfoFields: parseJson(survey.surveyorInfoFields),
      displayElapsedTime: survey.displayElapsedTime,
      showEndTime: survey.showEndTime,
      endDate: survey.endDate,
      fields: survey.fields.map((f) => ({
        id: f.id,
        type: f.type,
        order: f.order,
        label: f.label,
        subtitle: f.subtitle,
        required: f.required,
        disabled: f.disabled,
        titleBold: f.titleBold,
        titleItalic: f.titleItalic,
        titleUnderline: f.titleUnderline,
        headingProps: parseJson(f.headingProps),
        paragraphProps: parseJson(f.paragraphProps),
        props: parseJson(f.props),
      })),
    };
  }

  async submit(id: string, dto: SubmitResponseDto, user?: JwtPayload) {
    const survey = await this.prisma.survey.findUnique({
      where: { id },
      include: {
        fields: {
          where: { disabled: false },
          select: { id: true, type: true, required: true },
        },
      },
    });
    this.assertOpen(survey);

    // Surveyor info: every field the owner ticked in the Publish tab is required.
    let surveyorInfo: Record<string, string> | undefined;
    if (survey.whoFillOut === 'lygApp') {
      // Who answered comes from the login token, never from the request body.
      surveyorInfo = await this.loggedInInfo(this.assertLoggedIn(user));
    } else if (survey.whoFillOut === 'lyGroup') {
      const keys =
        (parseJson(survey.surveyorInfoFields) as string[] | null) ?? [];
      surveyorInfo = {};
      for (const key of keys) {
        const raw = dto.surveyorInfo?.[key];
        const value = typeof raw === 'string' ? raw.trim() : '';
        if (!value)
          throw new BadRequestException(`Missing surveyor info: ${key}`);
        surveyorInfo[key] = value;
      }
    }

    // Answers must belong to this survey's answerable fields; required ones must be filled.
    const answerable = new Map(
      survey.fields
        .filter((f) => !DISPLAY_ONLY_TYPES.has(f.type))
        .map((f) => [f.id, f]),
    );
    const answers = new Map<string, unknown>();
    for (const answer of dto.answers) {
      const field = answerable.get(answer.fieldId);
      if (!field) {
        throw new BadRequestException(`Unknown field: ${answer.fieldId}`);
      }
      if (isEmptyAnswer(answer.value)) continue;
      answers.set(
        answer.fieldId,
        field.type === 'upload'
          ? await this.checkUploadAnswer(id, answer.value)
          : answer.value,
      );
    }
    for (const field of answerable.values()) {
      if (field.required && !answers.has(field.id)) {
        throw new BadRequestException(`Required field is missing: ${field.id}`);
      }
    }

    const response = await this.prisma.$transaction(async (tx) => {
      const created = await tx.surveyResponse.create({
        data: {
          surveyId: id,
          submittedByUserId: surveyorInfo?.Person_ID,
          submittedByFactory: surveyorInfo?.Factory,
          surveyorInfo: surveyorInfo ? JSON.stringify(surveyorInfo) : undefined,
          elapsedSeconds: dto.elapsedSeconds,
          answers: {
            create: [...answers].map(([fieldId, value]) => ({
              fieldId,
              value: JSON.stringify(value),
            })),
          },
        },
        select: { id: true, submittedAt: true },
      });
      await tx.survey.update({
        where: { id },
        data: { responsesCount: { increment: 1 } },
      });
      return created;
    });

    return response;
  }

  /**
   * Stores one file for an `upload` field of an open survey. The respondent's
   * page uploads each file as soon as it is picked, then sends the returned
   * metadata as that field's answer on submit.
   */
  async uploadFile(
    id: string,
    fieldId: string | undefined,
    file: Express.Multer.File | undefined,
    user?: JwtPayload,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    if (!fieldId) throw new BadRequestException('Missing fieldId');

    const survey = await this.prisma.survey.findUnique({
      where: { id },
      select: {
        status: true,
        endDate: true,
        whoFillOut: true,
        fields: {
          where: { id: fieldId, disabled: false, type: 'upload' },
          select: { id: true },
        },
      },
    });
    this.assertOpen(survey);
    if (survey.whoFillOut === 'lygApp') this.assertLoggedIn(user);
    if (survey.fields.length === 0) {
      throw new BadRequestException('This field does not accept files');
    }

    return this.files.save(id, file);
  }

  /**
   * An upload answer must be a list of files that were really uploaded for
   * this survey; only the known metadata keys are kept.
   */
  private async checkUploadAnswer(
    surveyId: string,
    value: unknown,
  ): Promise<UploadedFileMeta[]> {
    if (!Array.isArray(value) || value.length > MAX_FILES_PER_FIELD) {
      throw new BadRequestException('Invalid upload answer');
    }
    const files: UploadedFileMeta[] = [];
    for (const item of value as Partial<UploadedFileMeta>[]) {
      if (
        typeof item?.fileId !== 'string' ||
        !(await this.files.exists(surveyId, item.fileId))
      ) {
        throw new BadRequestException('Uploaded file not found');
      }
      files.push({
        fileId: item.fileId,
        name:
          typeof item.name === 'string' ? item.name.slice(0, 255) : item.fileId,
        size: typeof item.size === 'number' ? item.size : 0,
        mimeType:
          typeof item.mimeType === 'string' ? item.mimeType.slice(0, 255) : '',
      });
    }
    return files;
  }

  /** LYG APP surveys: only signed-in accounts (e.g. LYV12345 + password). */
  private assertLoggedIn(user: JwtPayload | undefined): JwtPayload {
    if (!user) throw new UnauthorizedException('Login required');
    return user;
  }

  /** Surveyor info for a signed-in respondent, looked up in HRIS. */
  private async loggedInInfo(
    user: JwtPayload,
  ): Promise<Record<string, string>> {
    const [row] = await this.hris.query<{ fullName: string | null }>(
      user.factory,
      'SELECT fullName FROM users WHERE userId = @userId',
      { userId: { type: VarChar, value: user.sub } },
    );
    if (!row) throw new UnauthorizedException('Account not found');
    return {
      Person_ID: user.sub,
      Person_Name: row.fullName ?? '',
      Factory: user.factory,
    };
  }

  /** 404 when missing, 403 when not published yet / closed / past its end date. */
  private assertOpen<T extends { status: string; endDate: Date | null }>(
    survey: T | null,
  ): asserts survey is T {
    if (!survey) throw new NotFoundException('Survey not found');
    if (survey.status !== 'open') {
      throw new ForbiddenException('This survey is not open for responses');
    }
    if (survey.endDate && survey.endDate.getTime() < Date.now()) {
      throw new ForbiddenException('This survey has ended');
    }
  }
}
