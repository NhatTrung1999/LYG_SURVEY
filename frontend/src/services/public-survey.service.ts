import type { UploadedFile } from '@/lib/surveyAnswers';
import type { WhoFillOut } from '@/types/survey';
import { apiFetch } from './api';
import type { SurveyFieldDto } from './survey.service';

/** What a respondent's fill-out page receives — no owner / collaborator info. */
export interface PublicSurveyDto {
  id: string;
  title: string;
  layout: 'classic' | 'card';
  backgroundImageUrl: string | null;
  transparent: boolean;
  whoFillOut: WhoFillOut;
  surveyorInfoFields: string[] | null;
  displayElapsedTime: boolean;
  showEndTime: boolean;
  endDate: string | null;
  fields: SurveyFieldDto[];
}

export interface SubmitResponsePayload {
  surveyorInfo?: Record<string, string>;
  elapsedSeconds?: number;
  answers: { fieldId: string; value: unknown }[];
}

export function getPublicSurvey(id: string) {
  return apiFetch<PublicSurveyDto>(`/public/surveys/${encodeURIComponent(id)}`);
}

export function submitSurveyResponse(id: string, payload: SubmitResponsePayload) {
  return apiFetch<{ id: string; submittedAt: string }>(
    `/public/surveys/${encodeURIComponent(id)}/responses`,
    { method: 'POST', body: JSON.stringify(payload) },
  );
}

/** Uploads one file for an `upload` field; the result goes into that field's answer. */
export function uploadSurveyFile(surveyId: string, fieldId: string, file: File) {
  const form = new FormData();
  form.append('fieldId', fieldId);
  form.append('file', file);
  return apiFetch<UploadedFile>(`/public/surveys/${encodeURIComponent(surveyId)}/files`, {
    method: 'POST',
    body: form,
  });
}

/**
 * Link respondents open to fill the survey (route /s/:id in this app).
 * VITE_PUBLIC_APP_URL sets the address others can reach (e.g. the LAN IP or
 * domain) — otherwise a link built while browsing on localhost is useless to them.
 */
export function surveyShareUrl(id: string) {
  const base = (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined) || window.location.origin;
  return `${base.replace(/\/+$/, '')}/s/${encodeURIComponent(id)}`;
}
