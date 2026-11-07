import type { OptionNode, SurveyField, SurveyFieldType } from '@/types/survey';

/**
 * Shape of one answer, by field type:
 * - shortText / longText / inputDate / singleChoice / dropdown / signature: string
 * - multipleChoice: string[]
 * - starRating / scaleRating: number
 * - inputTable: { [question]: answer | answer[] }
 * - evaluateImportant: { [firstOrLastAnswerLabel]: question | question[] }
 * - options: { option, subOption }
 * - upload: UploadedFile[]
 */
export type AnswerValue =
  | string
  | string[]
  | number
  | Record<string, string | string[]>
  | UploadedFile[]
  | undefined;

/** A file already stored on the server (returned by the upload endpoint). */
export interface UploadedFile {
  fileId: string;
  name: string;
  size: number;
  mimeType: string;
}

// Mirrors the backend limits in SurveyFilesService.
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
export const MAX_FILES_PER_FIELD = 10;
const BLOCKED_EXTENSIONS = new Set([
  '.exe', '.msi', '.bat', '.cmd', '.com', '.scr', '.pif', '.cpl', '.dll', '.sys',
  '.ps1', '.psm1', '.vbs', '.vbe', '.js', '.jse', '.wsf', '.wsh', '.hta', '.jar',
  '.sh', '.php', '.asp', '.aspx', '.jsp', '.html', '.htm', '.svg', '.reg', '.lnk',
]);

/** Client-side pre-check so obviously rejected files fail fast. */
export function uploadProblem(file: File): 'tooLarge' | 'blocked' | null {
  if (file.size > MAX_UPLOAD_BYTES) return 'tooLarge';
  const dot = file.name.lastIndexOf('.');
  if (dot !== -1 && BLOCKED_EXTENSIONS.has(file.name.slice(dot).toLowerCase())) return 'blocked';
  return null;
}

/** "3m 05s" / "42s" / "—" for a time spent filling a survey. */
export function formatDuration(seconds: number | null | undefined) {
  if (seconds === null || seconds === undefined) return '—';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Types that only show content and never take an answer. */
export const DISPLAY_ONLY_TYPES = new Set<SurveyFieldType>([
  'heading',
  'paragraph',
  'image',
  'video',
  'divider',
  'pageBreak',
]);

export function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

/** Key of an inputTable row in the answer object (falls back to its position for blank questions). */
export function tableRowKey(question: string, index: number) {
  return question || `#${index + 1}`;
}

/** Whether a field's answer counts as filled in (for required-field checks). */
export function isAnswered(field: SurveyField, value: AnswerValue): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'number') return true;
  if (typeof value === 'string') return value.trim() !== '';
  if (Array.isArray(value)) return value.length > 0;

  const props = field.props ?? {};
  if (field.type === 'inputTable') {
    // Every row of the table needs an answer.
    return stringList(props.questions).every((q, i) => {
      const cell = value[tableRowKey(q, i)];
      return Array.isArray(cell) ? cell.length > 0 : !!cell;
    });
  }
  if (field.type === 'evaluateImportant') {
    const answers = stringList(props.answers);
    const columns = [answers[0], answers[answers.length - 1]].filter(Boolean);
    return columns.every((col) => {
      const cell = value[col];
      return Array.isArray(cell) ? cell.length > 0 : !!cell;
    });
  }
  if (field.type === 'options') {
    const selected = value as Record<string, string>;
    if (!selected.option) return false;
    const node = (props.tree as OptionNode[] | undefined)?.find((n) => n.label === selected.option);
    return !node || node.children.filter(Boolean).length === 0 || !!selected.subOption;
  }
  return Object.keys(value).length > 0;
}
