import type { SurveyField } from '../generated/prisma/client';

/**
 * Pure helpers that turn stored answers into per-question statistics and
 * readable text (for the Excel export). No database access here.
 *
 * Stored answer shapes (SurveyAnswer.value, JSON), by field type:
 *   shortText / longText / inputDate / singleChoice / dropdown / signature: string
 *   multipleChoice: string[]            starRating / scaleRating: number
 *   inputTable: { [question]: answer | answer[] }
 *   evaluateImportant: { [firstOrLastAnswerLabel]: question | question[] }
 *   options: { option, subOption? }     upload: { fileId, name, size, mimeType }[]
 */

export const DISPLAY_ONLY_TYPES = new Set([
  'heading',
  'paragraph',
  'image',
  'video',
  'divider',
  'pageBreak',
]);

const TEXT_SAMPLE_LIMIT = 10;

export interface AnswerRow {
  fieldId: string;
  value: unknown;
  submittedAt: Date;
}

interface CountItem {
  label: string;
  count: number;
}

export type FieldStats = {
  fieldId: string;
  type: string;
  label: string;
  required: boolean;
  /** Number of responses that answered this question. */
  answered: number;
} & (
  | { kind: 'choice'; multiple: boolean; options: CountItem[] }
  | { kind: 'rating'; distribution: CountItem[]; average: number | null }
  | { kind: 'grid'; rows: string[]; columns: string[]; counts: number[][] }
  | { kind: 'options'; options: (CountItem & { children: CountItem[] })[] }
  | { kind: 'text'; samples: { value: string; submittedAt: Date }[] }
  | { kind: 'files'; fileCount: number }
  | { kind: 'count' }
);

type Props = Record<string, unknown>;

function parseJson(v: string | null): unknown {
  if (!v) return null;
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
}

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string')
    : [];
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function fieldProps(field: SurveyField): Props {
  return asRecord(parseJson(field.props));
}

/** Label of a field as shown in reports (headings keep their title). */
export function fieldLabel(field: SurveyField): string {
  return field.label || field.id;
}

/** Counter that keeps defined options first (in order), then unexpected values. */
function counter(defined: string[]) {
  const counts = new Map<string, number>(defined.map((d) => [d, 0]));
  return {
    add(label: string) {
      counts.set(label, (counts.get(label) ?? 0) + 1);
    },
    items(): CountItem[] {
      return [...counts].map(([label, count]) => ({ label, count }));
    },
  };
}

function tableRowKey(question: string, index: number) {
  return question || `#${index + 1}`;
}

export function buildFieldStats(
  field: SurveyField,
  rows: AnswerRow[],
): FieldStats {
  const base = {
    fieldId: field.id,
    type: field.type,
    label: fieldLabel(field),
    required: field.required,
    answered: rows.length,
  };
  const props = fieldProps(field);

  switch (field.type) {
    case 'singleChoice':
    case 'dropdown':
    case 'multipleChoice': {
      const c = counter(strings(props.options).filter(Boolean));
      for (const row of rows) {
        const picked =
          field.type === 'multipleChoice'
            ? strings(row.value)
            : typeof row.value === 'string'
              ? [row.value]
              : [];
        picked.forEach((p) => c.add(p));
      }
      return {
        ...base,
        kind: 'choice',
        multiple: field.type === 'multipleChoice',
        options: c.items(),
      };
    }

    case 'starRating':
    case 'scaleRating': {
      const c = counter(['1', '2', '3', '4', '5']);
      let sum = 0;
      let n = 0;
      for (const row of rows) {
        if (typeof row.value !== 'number') continue;
        c.add(String(row.value));
        sum += row.value;
        n += 1;
      }
      return {
        ...base,
        kind: 'rating',
        distribution: c.items(),
        average: n > 0 ? sum / n : null,
      };
    }

    case 'inputTable':
    case 'evaluateImportant': {
      const questions = strings(props.questions);
      const answers = strings(props.answers);
      const isTable = field.type === 'inputTable';
      // inputTable: rows = questions, columns = answers.
      // evaluateImportant: rows = questions, columns = first / last answer label.
      const columns = isTable
        ? answers
        : [answers[0], answers[answers.length - 1]].filter(
            (a): a is string => !!a,
          );
      const rowLabels = questions.map((q, i) => q || `#${i + 1}`);
      const counts = rowLabels.map(() => columns.map(() => 0));

      for (const row of rows) {
        const value = asRecord(row.value);
        if (isTable) {
          questions.forEach((q, qi) => {
            const cell = value[tableRowKey(q, qi)];
            const picked = Array.isArray(cell) ? strings(cell) : [cell];
            picked.forEach((a) => {
              const ci = columns.indexOf(a as string);
              if (ci !== -1) counts[qi][ci] += 1;
            });
          });
        } else {
          columns.forEach((col, ci) => {
            const cell = value[col];
            const picked = Array.isArray(cell) ? strings(cell) : [cell];
            picked.forEach((q) => {
              const qi = questions.indexOf(q as string);
              if (qi !== -1) counts[qi][ci] += 1;
            });
          });
        }
      }
      return { ...base, kind: 'grid', rows: rowLabels, columns, counts };
    }

    case 'options': {
      const tree = (Array.isArray(props.tree) ? props.tree : [])
        .map(asRecord)
        .filter((n) => typeof n.label === 'string' && n.label);
      const top = counter(tree.map((n) => n.label as string));
      const children = new Map(
        tree.map((n) => [
          n.label as string,
          counter(strings(n.children).filter(Boolean)),
        ]),
      );
      for (const row of rows) {
        const value = asRecord(row.value);
        if (typeof value.option !== 'string') continue;
        top.add(value.option);
        if (typeof value.subOption === 'string' && value.subOption) {
          if (!children.has(value.option))
            children.set(value.option, counter([]));
          children.get(value.option)!.add(value.subOption);
        }
      }
      return {
        ...base,
        kind: 'options',
        options: top.items().map((item) => ({
          ...item,
          children: children.get(item.label)?.items() ?? [],
        })),
      };
    }

    case 'shortText':
    case 'longText':
    case 'inputDate':
      return {
        ...base,
        kind: 'text',
        samples: [...rows]
          .sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime())
          .slice(0, TEXT_SAMPLE_LIMIT)
          .map((r) => ({ value: String(r.value), submittedAt: r.submittedAt })),
      };

    case 'upload':
      return {
        ...base,
        kind: 'files',
        fileCount: rows.reduce(
          (n, r) => n + (Array.isArray(r.value) ? r.value.length : 0),
          0,
        ),
      };

    default:
      // signature and anything else: how many answered is what matters.
      return { ...base, kind: 'count' };
  }
}

/** One answer as plain text, for spreadsheet cells. */
export function formatAnswerText(field: SurveyField, value: unknown): string {
  if (value === null || value === undefined) return '';
  switch (field.type) {
    case 'signature':
      return typeof value === 'string' && value ? '[Signature]' : '';
    case 'upload':
      return Array.isArray(value)
        ? value
            .map((f) => asRecord(f).name)
            .filter(Boolean)
            .join(', ')
        : '';
    case 'options': {
      const v = asRecord(value);
      return [v.option, v.subOption].filter(Boolean).join(' / ');
    }
    case 'inputTable':
    case 'evaluateImportant':
      return Object.entries(asRecord(value))
        .map(
          ([k, v]) =>
            `${k}: ${Array.isArray(v) ? strings(v).join(', ') : String(v)}`,
        )
        .join('; ');
    default:
      if (Array.isArray(value)) return strings(value).join(', ');
      if (typeof value === 'string') return value;
      if (typeof value === 'number' || typeof value === 'boolean')
        return String(value);
      return JSON.stringify(value);
  }
}

/** Answer values are stored as JSON strings; a broken one reads as empty. */
export function parseAnswerValue(raw: string | null): unknown {
  return parseJson(raw);
}
