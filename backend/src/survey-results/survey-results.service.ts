import { Injectable, NotFoundException } from '@nestjs/common';
import ExcelJS from 'exceljs';
import type { JwtPayload } from '../auth/types/jwt-payload.interface';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SurveysService } from '../surveys/surveys.service';
import { SurveyFilesService } from '../uploads/survey-files.service';
import {
  buildFieldStats,
  DISPLAY_ONLY_TYPES,
  fieldLabel,
  formatAnswerText,
  parseAnswerValue,
  type AnswerRow,
} from './survey-stats';

const MAX_PAGE_SIZE = 100;

function parseInfo(raw: string | null): Record<string, string> | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return null;
  }
}

/** Clamp the browser's timezone offset (minutes east of UTC) to a sane range. */
function safeOffset(tzOffset: number | undefined) {
  return Number.isFinite(tzOffset)
    ? Math.max(-14 * 60, Math.min(14 * 60, Math.trunc(tzOffset!)))
    : 0;
}

/**
 * Reports on a survey's responses: summary + per-question statistics, the
 * response list/detail, deleting a response, and the Excel export.
 * Owner / collaborator only (checked through SurveysService).
 */
@Injectable()
export class SurveyResultsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly surveys: SurveysService,
    private readonly files: SurveyFilesService,
  ) {}

  async getStats(id: string, tzOffset: number | undefined, user: JwtPayload) {
    await this.surveys.assertCanEdit(id, user);
    const offset = safeOffset(tzOffset);

    const survey = await this.prisma.survey.findUniqueOrThrow({
      where: { id },
      include: { fields: { orderBy: { order: 'asc' } } },
    });

    // Summary and per-day counts straight in SQL. submittedAt is stored in UTC,
    // so it is shifted by the viewer's offset before taking the date.
    const [summary] = await this.prisma.$queryRaw<
      {
        total: number;
        avgElapsed: number | null;
        firstAt: Date | null;
        lastAt: Date | null;
      }[]
    >`
      SELECT COUNT(*)                                 AS total,
             AVG(CAST(elapsedSeconds AS FLOAT))       AS avgElapsed,
             MIN(submittedAt)                         AS firstAt,
             MAX(submittedAt)                         AS lastAt
      FROM [dbo].[SurveyResponse]
      WHERE surveyId = ${id}
    `;

    const timeline = await this.prisma.$queryRaw<
      { day: Date; total: number }[]
    >`
      SELECT day, COUNT(*) AS total
      FROM (
        -- every interpolated value becomes its own @P parameter, so the day
        -- expression is computed once here; repeating it in GROUP BY would not match.
        SELECT CAST(DATEADD(MINUTE, ${offset}, submittedAt) AS DATE) AS day
        FROM [dbo].[SurveyResponse]
        WHERE surveyId = ${id}
      ) AS r
      GROUP BY day
      ORDER BY day
    `;

    // Per-question numbers depend on each field's JSON props, so they are
    // computed here rather than in SQL.
    const answers = await this.prisma.surveyAnswer.findMany({
      where: { response: { surveyId: id } },
      select: {
        fieldId: true,
        value: true,
        response: { select: { submittedAt: true } },
      },
    });
    const byField = new Map<string, AnswerRow[]>();
    for (const a of answers) {
      const list = byField.get(a.fieldId) ?? [];
      list.push({
        fieldId: a.fieldId,
        value: parseAnswerValue(a.value),
        submittedAt: a.response.submittedAt,
      });
      byField.set(a.fieldId, list);
    }

    return {
      summary: {
        total: summary?.total ?? 0,
        avgElapsedSeconds: summary?.avgElapsed ?? null,
        firstAt: summary?.firstAt ?? null,
        lastAt: summary?.lastAt ?? null,
      },
      timeline: timeline.map((t) => ({
        // DATE comes back as midnight UTC; keep just the calendar day.
        day: t.day.toISOString().slice(0, 10),
        total: t.total,
      })),
      fields: survey.fields
        .filter((f) => !DISPLAY_ONLY_TYPES.has(f.type))
        .map((f) => buildFieldStats(f, byField.get(f.id) ?? [])),
    };
  }

  async listResponses(
    id: string,
    query: { page?: number; pageSize?: number; search?: string },
    user: JwtPayload,
  ) {
    await this.surveys.assertCanEdit(id, user);
    const page = Math.max(1, Math.trunc(query.page ?? 1));
    const pageSize = Math.min(
      MAX_PAGE_SIZE,
      Math.max(1, Math.trunc(query.pageSize ?? 20)),
    );
    const search = query.search?.trim();

    const where: Prisma.SurveyResponseWhereInput = {
      surveyId: id,
      ...(search
        ? {
            OR: [
              { submittedByUserId: { contains: search } },
              { surveyorInfo: { contains: search } },
            ],
          }
        : {}),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.surveyResponse.count({ where }),
      this.prisma.surveyResponse.findMany({
        where,
        orderBy: { submittedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          submittedAt: true,
          elapsedSeconds: true,
          surveyorInfo: true,
          _count: { select: { answers: true } },
        },
      }),
    ]);

    return {
      total,
      page,
      pageSize,
      items: items.map((r) => ({
        id: r.id,
        submittedAt: r.submittedAt,
        elapsedSeconds: r.elapsedSeconds,
        surveyorInfo: parseInfo(r.surveyorInfo),
        answerCount: r._count.answers,
      })),
    };
  }

  async getResponse(id: string, responseId: string, user: JwtPayload) {
    await this.surveys.assertCanEdit(id, user);
    const response = await this.prisma.surveyResponse.findFirst({
      where: { id: responseId, surveyId: id },
      include: { answers: { select: { fieldId: true, value: true } } },
    });
    if (!response) throw new NotFoundException('Response not found');

    return {
      id: response.id,
      submittedAt: response.submittedAt,
      elapsedSeconds: response.elapsedSeconds,
      surveyorInfo: parseInfo(response.surveyorInfo),
      answers: response.answers.map((a) => ({
        fieldId: a.fieldId,
        value: parseAnswerValue(a.value),
      })),
    };
  }

  /** Removes one response (e.g. spam) and the files it uploaded. */
  async deleteResponse(id: string, responseId: string, user: JwtPayload) {
    await this.surveys.assertCanEdit(id, user);
    const response = await this.prisma.surveyResponse.findFirst({
      where: { id: responseId, surveyId: id },
      select: {
        id: true,
        answers: { select: { value: true, field: { select: { type: true } } } },
      },
    });
    if (!response) throw new NotFoundException('Response not found');

    await this.prisma.$transaction([
      // Answers go with the response (onDelete: Cascade).
      this.prisma.surveyResponse.delete({ where: { id: responseId } }),
      this.prisma.survey.update({
        where: { id },
        data: { responsesCount: { decrement: 1 } },
      }),
    ]);

    const fileIds = response.answers
      .filter((a) => a.field.type === 'upload')
      .flatMap((a) => {
        const value = parseAnswerValue(a.value);
        return Array.isArray(value)
          ? value
              .map((f) => (f as { fileId?: unknown })?.fileId)
              .filter((f): f is string => typeof f === 'string')
          : [];
      });
    await Promise.all(fileIds.map((f) => this.files.remove(id, f)));

    return { id: responseId };
  }

  /** All responses as an .xlsx workbook (one row per response). */
  async exportExcel(
    id: string,
    tzOffset: number | undefined,
    user: JwtPayload,
  ) {
    await this.surveys.assertCanEdit(id, user);
    const offset = safeOffset(tzOffset);

    const survey = await this.prisma.survey.findUniqueOrThrow({
      where: { id },
      include: { fields: { orderBy: { order: 'asc' } } },
    });
    const fields = survey.fields.filter((f) => !DISPLAY_ONLY_TYPES.has(f.type));
    const infoKeys =
      survey.whoFillOut === 'lyGroup'
        ? ((parseAnswerValue(survey.surveyorInfoFields) as string[] | null) ??
          [])
        : survey.whoFillOut === 'lygApp'
          ? ['Person_ID', 'Person_Name', 'Factory'] // from the respondent's login
          : [];

    const responses = await this.prisma.surveyResponse.findMany({
      where: { surveyId: id },
      orderBy: { submittedAt: 'asc' },
      include: { answers: { select: { fieldId: true, value: true } } },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Responses', {
      views: [{ state: 'frozen', ySplit: 1 }],
    });
    sheet.columns = [
      { header: 'STT / No.', key: 'no', width: 8 },
      { header: 'Thời gian gửi / Submitted at', key: 'submittedAt', width: 22 },
      { header: 'Thời gian làm (giây) / Time (s)', key: 'elapsed', width: 14 },
      ...infoKeys.map((k) => ({ header: k, key: `info:${k}`, width: 18 })),
      ...fields.map((f, i) => ({
        header: `${i + 1}. ${fieldLabel(f)}`,
        key: `field:${f.id}`,
        width: 28,
      })),
    ];
    sheet.getRow(1).font = { bold: true };

    responses.forEach((r, index) => {
      const info = parseInfo(r.surveyorInfo) ?? {};
      const answers = new Map(
        r.answers.map((a) => [a.fieldId, parseAnswerValue(a.value)]),
      );
      const row: Record<string, unknown> = {
        no: index + 1,
        // Shift to the viewer's local time; Excel shows it as a plain date-time.
        submittedAt: new Date(r.submittedAt.getTime() + offset * 60_000),
        elapsed: r.elapsedSeconds,
      };
      infoKeys.forEach((k) => (row[`info:${k}`] = info[k] ?? ''));
      fields.forEach((f) => {
        const value = answers.get(f.id);
        row[`field:${f.id}`] =
          typeof value === 'number' ? value : formatAnswerText(f, value);
      });
      sheet.addRow(row);
    });
    sheet.getColumn('submittedAt').numFmt = 'yyyy-mm-dd hh:mm:ss';

    const buffer = await workbook.xlsx.writeBuffer();
    return { buffer: Buffer.from(buffer), title: survey.title };
  }
}
