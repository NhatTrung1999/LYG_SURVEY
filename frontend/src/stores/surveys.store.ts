import { create } from 'zustand';
import { formatRelativeTime } from '@/lib/utils';
import { fromFieldDto, getSurveys, toPublishSettings, type SurveyResponseDto } from '@/services/survey.service';
import type { PublishSettings, SurveyField } from '@/types/survey';

export type SurveyStatus = 'open' | 'draft' | 'closed' | 'archived';

export interface SurveyRow {
  id: string;
  title: string;
  responses: number;
  updatedAt: string;
  status: SurveyStatus;
  // The fields actually built in the Survey Builder for this survey —
  // undefined/empty for a survey that has no fields yet.
  fields?: SurveyField[];
  // Only meaningful for archived surveys: 'public' ones also show up in
  // Survey Bank as reusable templates. Defaults to private.
  visibility?: 'public' | 'private';
  // True once the row exists in the database (loaded from / saved to the API).
  // Rows created or cloned on the client stay false until the first save, so
  // the builder knows whether Save should POST (create) or PUT (overwrite).
  persisted?: boolean;
  // Publish-tab settings as stored in the database (rows loaded from the API).
  settings?: PublishSettings;
}

interface SurveysStore {
  surveys: SurveyRow[];
  loading: boolean;
  setSurveys: (updater: SurveyRow[] | ((prev: SurveyRow[]) => SurveyRow[])) => void;
  /** Loads the list from GET /surveys; `language` formats the "updated" time. */
  fetchSurveys: (language: string) => Promise<void>;
}

/**
 * Mirrors the backend's isContentLocked: once a survey is open or has any
 * response, its questions / answers / appearance can't change any more (so
 * every respondent answers the same form and no answer is lost). Only
 * LiveSettings stay editable; to change the rest, clone it.
 */
export function isContentLocked(row: SurveyRow | undefined) {
  return Boolean(row?.persisted && (row.status === 'open' || row.responses > 0));
}

/** API survey -> list row; `language` formats the "updated" time. */
export function toSurveyRow(survey: SurveyResponseDto, language: string): SurveyRow {
  return {
    id: survey.id,
    title: survey.title,
    responses: survey.responsesCount,
    updatedAt: formatRelativeTime(survey.updatedAt, language),
    status: survey.status,
    visibility: survey.visibility,
    fields: survey.fields.map(fromFieldDto),
    persisted: true,
    settings: toPublishSettings(survey),
  };
}

// In-memory store shared by Home / Archive / Survey Bank / Builder, so edits
// in the builder survive navigating back to a list page.
export const useSurveysStore = create<SurveysStore>((set) => ({
  surveys: [],
  // Starts true: ProtectedLayout kicks off the first fetch on mount, and the
  // list pages should show a loading state rather than a flash of "empty".
  loading: true,
  setSurveys: (updater) =>
    set((state) => ({
      surveys: typeof updater === 'function' ? (updater as (prev: SurveyRow[]) => SurveyRow[])(state.surveys) : updater,
    })),
  fetchSurveys: async (language) => {
    set({ loading: true });
    try {
      const data = await getSurveys();
      set({ surveys: data.map((survey) => toSurveyRow(survey, language)) });
    } finally {
      set({ loading: false });
    }
  },
}));
