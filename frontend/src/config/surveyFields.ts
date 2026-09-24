import {
  AlignLeft,
  BarChart3,
  CalendarDays,
  ChevronDownSquare,
  CircleDot,
  Grid2x2,
  Heading as HeadingIcon,
  Image as ImageIcon,
  Keyboard,
  Minus,
  Pilcrow,
  SeparatorHorizontal,
  Signature as SignatureIcon,
  Square,
  SquareCheck,
  Star,
  Table2,
  UploadCloud,
  Video as VideoIcon,
  type LucideIcon,
} from 'lucide-react';
import type { SurveyFieldType } from '@/types/survey';

export interface SurveyFieldConfig {
  type: SurveyFieldType;
  icon: LucideIcon;
  labelKey: string;
}

export interface SurveyFieldGroup {
  key: 'basic' | 'survey' | 'page';
  labelKey: string;
  fields: SurveyFieldConfig[];
}

export const SURVEY_FIELD_GROUPS: SurveyFieldGroup[] = [
  {
    key: 'basic',
    labelKey: 'surveyBuilder.groups.basic',
    fields: [
      { type: 'heading', icon: HeadingIcon, labelKey: 'surveyBuilder.palette.heading' },
      { type: 'paragraph', icon: Pilcrow, labelKey: 'surveyBuilder.palette.paragraph' },
      { type: 'shortText', icon: Keyboard, labelKey: 'surveyBuilder.palette.shortText' },
      { type: 'inputDate', icon: CalendarDays, labelKey: 'surveyBuilder.palette.inputDate' },
      { type: 'longText', icon: AlignLeft, labelKey: 'surveyBuilder.palette.longText' },
      { type: 'singleChoice', icon: CircleDot, labelKey: 'surveyBuilder.palette.singleChoice' },
      { type: 'multipleChoice', icon: SquareCheck, labelKey: 'surveyBuilder.palette.multipleChoice' },
      { type: 'image', icon: ImageIcon, labelKey: 'surveyBuilder.palette.image' },
      { type: 'video', icon: VideoIcon, labelKey: 'surveyBuilder.palette.video' },
      { type: 'dropdown', icon: ChevronDownSquare, labelKey: 'surveyBuilder.palette.dropdown' },
    ],
  },
  {
    key: 'survey',
    labelKey: 'surveyBuilder.groups.survey',
    fields: [
      { type: 'inputTable', icon: Table2, labelKey: 'surveyBuilder.palette.inputTable' },
      { type: 'evaluateImportant', icon: Grid2x2, labelKey: 'surveyBuilder.palette.evaluateImportant' },
      { type: 'starRating', icon: Star, labelKey: 'surveyBuilder.palette.starRating' },
      { type: 'scaleRating', icon: BarChart3, labelKey: 'surveyBuilder.palette.scaleRating' },
      { type: 'signature', icon: SignatureIcon, labelKey: 'surveyBuilder.palette.signature' },
      { type: 'upload', icon: UploadCloud, labelKey: 'surveyBuilder.palette.upload' },
      { type: 'options', icon: Square, labelKey: 'surveyBuilder.palette.options' },
    ],
  },
  {
    key: 'page',
    labelKey: 'surveyBuilder.groups.page',
    fields: [
      { type: 'divider', icon: Minus, labelKey: 'surveyBuilder.palette.divider' },
      { type: 'pageBreak', icon: SeparatorHorizontal, labelKey: 'surveyBuilder.palette.pageBreak' },
    ],
  },
];

export const SURVEY_FIELD_CONFIG: Record<SurveyFieldType, SurveyFieldConfig> = Object.fromEntries(
  SURVEY_FIELD_GROUPS.flatMap((group) => group.fields).map((field) => [field.type, field]),
) as Record<SurveyFieldType, SurveyFieldConfig>;
