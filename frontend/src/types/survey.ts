export type SurveyFieldType =
  | 'heading'
  | 'paragraph'
  | 'shortText'
  | 'inputDate'
  | 'longText'
  | 'singleChoice'
  | 'multipleChoice'
  | 'image'
  | 'video'
  | 'dropdown'
  | 'inputTable'
  | 'evaluateImportant'
  | 'starRating'
  | 'scaleRating'
  | 'signature'
  | 'upload'
  | 'options'
  | 'divider'
  | 'pageBreak';

export type TextAlign = 'left' | 'center' | 'right';

export interface HeadingProps {
  title: string;
  subtitle: string;
  align: TextAlign;
  titleColor: string;
  subtitleColor: string;
  fontSize: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

export function createDefaultHeadingProps(): HeadingProps {
  return {
    title: '',
    subtitle: '',
    align: 'left',
    titleColor: '#2C3344',
    subtitleColor: '#727479',
    fontSize: 24,
    bold: false,
    italic: false,
    underline: false,
  };
}

export interface ParagraphProps {
  align: TextAlign;
  color: string;
  fontSize: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

export function createDefaultParagraphProps(): ParagraphProps {
  return {
    align: 'left',
    color: '#42474D',
    fontSize: 14,
    bold: false,
    italic: false,
    underline: false,
  };
}

// The default text colours above are dark (made for light mode). Saved surveys
// store them as hex, so map exactly these defaults to the theme's text colours
// at render time; any colour the author picked themselves is kept as is.
const THEMED_DEFAULT_COLORS: Record<string, string> = {
  '#2c3344': 'var(--foreground)',
  '#42474d': 'var(--foreground)',
  '#000000': 'var(--foreground)',
  '#727479': 'var(--muted-foreground)',
};

/** CSS colour for a stored text colour: default colours follow light / dark mode. */
export function themedColor(color: unknown, fallback = 'var(--foreground)'): string {
  if (typeof color !== 'string' || !color) return fallback;
  return THEMED_DEFAULT_COLORS[color.toLowerCase()] ?? color;
}

export interface TitleStyle {
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

export function createDefaultTitleStyle(): TitleStyle {
  return { bold: false, italic: false, underline: false };
}

// Untyped, per-type settings bag. Each field type reads/writes a known
// subset of keys (see PropertiesPanel) — kept loose here rather than a
// bespoke interface per type, since Phase 1 only needs a handful of simple
// values per type rather than deep per-type validation.
export type FieldProps = Record<string, unknown>;

export function createDefaultProps(type: SurveyFieldType): FieldProps {
  switch (type) {
    case 'inputDate':
      return { time: false };
    case 'singleChoice':
    case 'multipleChoice':
    case 'dropdown':
      return { options: ['', ''] };
    case 'image':
    case 'video':
      return { width: 100, align: 'center' };
    case 'inputTable':
      return { questions: ['', ''], answers: ['', ''], multiple: false };
    case 'evaluateImportant':
      return { questions: ['', ''], answers: ['Most important', 'Least important'], multiple: false };
    case 'signature':
      return { titleColor: '#000000' };
    case 'options':
      return {
        tree: [
          { label: '', children: [''] },
          { label: '', children: [''] },
        ],
      };
    default:
      return {};
  }
}

export interface OptionNode {
  label: string;
  children: string[];
}

export type WhoFillOut = 'anonymous' | 'lyGroup' | 'lygApp';

/**
 * Survey-level settings stored on the Survey row: the builder's Publish tab,
 * plus the background chosen in the Background panel.
 */
export interface PublishSettings {
  /** `preset:<key>` or an uploaded `/public/backgrounds/...` path; null = none. */
  backgroundImageUrl: string | null;
  /** Question cards become see-through so the background shows. */
  transparent: boolean;
  /** 'classic' = all questions on one page; 'card' = one question per screen. */
  layout: 'classic' | 'card';
  visibility: 'public' | 'private';
  checkInOutEnabled: boolean;
  whoFillOut: WhoFillOut;
  /** Keys of SURVEYOR_INFO_FIELDS the respondent must fill (whoFillOut = 'lyGroup'). */
  surveyorInfoFields: string[];
  displayElapsedTime: boolean;
  showEndTime: boolean;
  /** ISO string, or null for no deadline. */
  endDate: string | null;
}

export function createDefaultPublishSettings(): PublishSettings {
  return {
    backgroundImageUrl: null,
    transparent: false,
    layout: 'classic',
    visibility: 'private',
    checkInOutEnabled: false,
    whoFillOut: 'lyGroup',
    surveyorInfoFields: ['Person_ID', 'Person_Name', 'Department_Name', 'Factory'],
    displayElapsedTime: true,
    showEndTime: false,
    endDate: null,
  };
}

export interface SurveyField {
  id: string;
  type: SurveyFieldType;
  label: string;
  subtitle?: string;
  titleStyle?: TitleStyle;
  required?: boolean;
  disabled?: boolean;
  heading?: HeadingProps;
  paragraph?: ParagraphProps;
  props?: FieldProps;
}
