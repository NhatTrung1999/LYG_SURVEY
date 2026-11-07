import type { AnswerValue } from '@/lib/surveyAnswers';
import { apiDownload, apiFetch } from './api';

interface CountItem {
  label: string;
  count: number;
}

/** Per-question statistics from GET /surveys/:id/stats (see backend survey-stats.ts). */
export type FieldStats = {
  fieldId: string;
  type: string;
  label: string;
  required: boolean;
  answered: number;
} & (
  | { kind: 'choice'; multiple: boolean; options: CountItem[] }
  | { kind: 'rating'; distribution: CountItem[]; average: number | null }
  | { kind: 'grid'; rows: string[]; columns: string[]; counts: number[][] }
  | { kind: 'options'; options: (CountItem & { children: CountItem[] })[] }
  | { kind: 'text'; samples: { value: string; submittedAt: string }[] }
  | { kind: 'files'; fileCount: number }
  | { kind: 'count' }
);

export interface SurveyStats {
  summary: {
    total: number;
    avgElapsedSeconds: number | null;
    firstAt: string | null;
    lastAt: string | null;
  };
  /** Responses per calendar day (in the viewer's timezone), `day` = YYYY-MM-DD. */
  timeline: { day: string; total: number }[];
  fields: FieldStats[];
}

export interface ResponseListItem {
  id: string;
  submittedAt: string;
  elapsedSeconds: number | null;
  surveyorInfo: Record<string, string> | null;
  answerCount: number;
}

export interface ResponseDetail {
  id: string;
  submittedAt: string;
  elapsedSeconds: number | null;
  surveyorInfo: Record<string, string> | null;
  answers: { fieldId: string; value: AnswerValue }[];
}

// Minutes east of UTC (Vietnam = 420); the server groups days in this zone.
const tzOffset = () => -new Date().getTimezoneOffset();
const base = (id: string) => `/surveys/${encodeURIComponent(id)}`;

export function getSurveyStats(id: string) {
  return apiFetch<SurveyStats>(`${base(id)}/stats?tzOffset=${tzOffset()}`);
}

export function listResponses(id: string, params: { page: number; pageSize: number; search?: string }) {
  const query = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) });
  if (params.search?.trim()) query.set('search', params.search.trim());
  return apiFetch<{ total: number; page: number; pageSize: number; items: ResponseListItem[] }>(
    `${base(id)}/responses?${query}`,
  );
}

export function getResponse(id: string, responseId: string) {
  return apiFetch<ResponseDetail>(`${base(id)}/responses/${encodeURIComponent(responseId)}`);
}

export function deleteResponse(id: string, responseId: string) {
  return apiFetch<{ id: string }>(`${base(id)}/responses/${encodeURIComponent(responseId)}`, {
    method: 'DELETE',
  });
}

export function exportResponsesExcel(id: string, title: string) {
  const safe = (title || 'survey').replace(/[\\/:*?"<>|]+/g, '_');
  return apiDownload(`${base(id)}/export?tzOffset=${tzOffset()}`, `${safe}.xlsx`);
}

/** One file a respondent uploaded (owner / collaborator only). */
export function downloadUploadedFile(id: string, fileId: string, name: string) {
  return apiDownload(
    `${base(id)}/files/${encodeURIComponent(fileId)}?name=${encodeURIComponent(name)}`,
    name,
  );
}
