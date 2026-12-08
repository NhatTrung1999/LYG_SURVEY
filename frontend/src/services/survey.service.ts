import type { PublishSettings, SurveyField } from '@/types/survey';
import { apiFetch } from './api';

export interface CreateSurveyPayload extends Partial<PublishSettings> {
  title: string;
  fields: SurveyField[];
  status?: 'open' | 'draft' | 'closed' | 'archived';
}

export interface SurveyFieldDto {
  id: string;
  type: SurveyField['type'];
  order: number;
  label: string;
  subtitle: string | null;
  required: boolean;
  disabled: boolean;
  titleBold: boolean;
  titleItalic: boolean;
  titleUnderline: boolean;
  headingProps: SurveyField['heading'] | null;
  paragraphProps: SurveyField['paragraph'] | null;
  props: SurveyField['props'] | null;
}

export interface SurveyResponseDto {
  id: string;
  title: string;
  status: 'open' | 'draft' | 'closed' | 'archived';
  visibility: 'public' | 'private';
  responsesCount: number;
  backgroundImageUrl: string | null;
  transparent: boolean;
  layout: 'classic' | 'card';
  checkInOutEnabled: boolean;
  whoFillOut: PublishSettings['whoFillOut'];
  surveyorInfoFields: string[] | null;
  displayElapsedTime: boolean;
  showEndTime: boolean;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
  fields: SurveyFieldDto[];
}

export function toPublishSettings(survey: SurveyResponseDto): PublishSettings {
  return {
    backgroundImageUrl: survey.backgroundImageUrl,
    transparent: survey.transparent,
    layout: survey.layout === 'card' ? 'card' : 'classic',
    visibility: survey.visibility,
    checkInOutEnabled: survey.checkInOutEnabled,
    whoFillOut: survey.whoFillOut,
    surveyorInfoFields: survey.surveyorInfoFields ?? [],
    displayElapsedTime: survey.displayElapsedTime,
    showEndTime: survey.showEndTime,
    endDate: survey.endDate,
  };
}

// Reverse of toFieldPayload: backend row -> builder SurveyField.
export function fromFieldDto(field: SurveyFieldDto): SurveyField {
  return {
    id: field.id,
    type: field.type,
    label: field.label,
    subtitle: field.subtitle ?? undefined,
    required: field.required,
    disabled: field.disabled,
    titleStyle: { bold: field.titleBold, italic: field.titleItalic, underline: field.titleUnderline },
    heading: field.headingProps ?? undefined,
    paragraph: field.paragraphProps ?? undefined,
    props: field.props ?? {},
  };
}

export function getSurveys() {
  return apiFetch<SurveyResponseDto[]>('/surveys');
}

// The builder's SurveyField shape differs from the backend's
// CreateSurveyFieldDto (nested titleStyle, heading/paragraph
// instead of headingProps/paragraphProps) — map it before sending, since the
// backend rejects unknown properties.
function toFieldPayload(field: SurveyField, order: number) {
  return {
    // Existing fields keep their DB id so the backend updates them in place;
    // new fields carry a temporary client id that the backend ignores.
    id: field.id,
    type: field.type,
    order,
    label: field.label,
    subtitle: field.subtitle,
    required: field.required,
    disabled: field.disabled,
    titleBold: field.titleStyle?.bold,
    titleItalic: field.titleStyle?.italic,
    titleUnderline: field.titleStyle?.underline,
    headingProps: field.heading,
    paragraphProps: field.paragraph,
    props: field.props,
  };
}

export function createSurvey({ fields, ...rest }: CreateSurveyPayload) {
  return apiFetch<SurveyResponseDto>('/surveys', {
    method: 'POST',
    body: JSON.stringify({ ...rest, fields: fields.map(toFieldPayload) }),
  });
}

/** Uploads a form background image; store the returned `url` as backgroundImageUrl. */
export function uploadBackground(file: File) {
  const form = new FormData();
  form.append('file', file);
  return apiFetch<{ url: string }>('/backgrounds', { method: 'POST', body: form });
}

/** Uploads the picture / clip of an image or video block; store `url` in props.src. */
export function uploadMedia(kind: 'image' | 'video', file: File) {
  const form = new FormData();
  form.append('file', file);
  return apiFetch<{ url: string }>(`/media?kind=${kind}`, { method: 'POST', body: form });
}

export function updateSurveyStatus(id: string, status: SurveyResponseDto['status']) {
  return apiFetch<SurveyResponseDto>(`/surveys/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

/** Server-side copy (survey + fields) as a new private draft owned by the caller. */
export function cloneSurvey(id: string, title?: string) {
  return apiFetch<SurveyResponseDto>(`/surveys/${encodeURIComponent(id)}/clone`, {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
}

export function deleteSurvey(id: string) {
  return apiFetch<{ id: string }>(`/surveys/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/**
 * Settings that stay editable once the survey is locked (open or has
 * responses) — the backend rejects a full updateSurvey then.
 */
export type LiveSettings = Pick<PublishSettings, 'visibility' | 'showEndTime' | 'endDate'>;

export function updateLiveSettings(id: string, settings: LiveSettings) {
  return apiFetch<SurveyResponseDto>(`/surveys/${encodeURIComponent(id)}/settings`, {
    method: 'PATCH',
    body: JSON.stringify(settings),
  });
}

/** Overwrites an existing survey; `fields` is the complete, final list. */
export function updateSurvey(id: string, { fields, ...rest }: CreateSurveyPayload) {
  return apiFetch<SurveyResponseDto>(`/surveys/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({ ...rest, fields: fields.map(toFieldPayload) }),
  });
}
