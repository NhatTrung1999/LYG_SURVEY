import { create } from 'zustand';
import type { SurveyField } from '@/types/survey';

export type SurveyStatus = 'open' | 'draft' | 'closed' | 'archived';

export interface SurveyRow {
  id: string;
  title: string;
  responses: number;
  updatedAt: string;
  status: SurveyStatus;
  // The fields actually built in the Survey Builder for this survey —
  // undefined/empty for the mock rows that were never opened in the builder.
  fields?: SurveyField[];
  // Only meaningful for archived surveys: 'public' ones also show up in
  // Survey Bank as reusable templates. Defaults to private.
  visibility?: 'public' | 'private';
}

// Placeholder data until the survey API exists.
const INITIAL_SURVEYS: SurveyRow[] = [
  {
    id: '1',
    title: 'Khảo sát hài lòng khách hàng Q3',
    responses: 482,
    updatedAt: '2 giờ trước',
    status: 'open',
  },
  {
    id: '2',
    title: 'Khảo sát mức độ gắn kết nhân viên 2026',
    responses: 356,
    updatedAt: '5 giờ trước',
    status: 'open',
  },
  {
    id: '3',
    title: 'Đánh giá quy trình onboarding',
    responses: 0,
    updatedAt: '1 ngày trước',
    status: 'draft',
  },
  {
    id: '4',
    title: 'Phản hồi tính năng mới — Beta',
    responses: 12,
    updatedAt: '2 ngày trước',
    status: 'draft',
  },
  {
    id: '5',
    title: 'Khảo sát sự kiện tháng 8',
    responses: 1204,
    updatedAt: '3 tuần trước',
    status: 'archived',
  },
  {
    id: '6',
    title: 'Đánh giá dịch vụ hỗ trợ khách hàng',
    responses: 897,
    updatedAt: '1 tháng trước',
    status: 'archived',
    visibility: 'public',
  },
  {
    id: '7',
    title: 'Khảo sát nội bộ Q1 2025',
    responses: 342,
    updatedAt: '6 tháng trước',
    status: 'closed',
  },
];

interface SurveysStore {
  surveys: SurveyRow[];
  setSurveys: (updater: SurveyRow[] | ((prev: SurveyRow[]) => SurveyRow[])) => void;
}

// A plain in-memory store (not persisted to localStorage/backend) — it just
// needs to survive navigating away to the builder and back, unlike
// component-local state which would reset.
export const useSurveysStore = create<SurveysStore>((set) => ({
  surveys: INITIAL_SURVEYS,
  setSurveys: (updater) =>
    set((state) => ({
      surveys: typeof updater === 'function' ? (updater as (prev: SurveyRow[]) => SurveyRow[])(state.surveys) : updater,
    })),
}));
