import { ChevronDown, Image as ImageIcon, Inbox, Star, Video as VideoIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import {
  createDefaultHeadingProps,
  createDefaultParagraphProps,
  createDefaultProps,
  createDefaultTitleStyle,
  type OptionNode,
  type SurveyField,
  type SurveyFieldType,
  type TextAlign,
} from '@/types/survey';

interface DynamicFieldsPreviewProps {
  fields: SurveyField[];
}

function PreviewControl({
  field,
  placeholder,
  optionPlaceholder,
}: {
  field: SurveyField;
  placeholder: string;
  optionPlaceholder: string;
}) {
  const props = field.props ?? createDefaultProps(field.type);

  switch (field.type) {
    case 'longText':
      return <textarea disabled rows={3} className="w-full rounded-md border bg-muted/40 px-3 py-2 text-sm" />;
    case 'inputDate':
      return (
        <input
          disabled
          type={props.time ? 'datetime-local' : 'date'}
          className="h-9 w-full rounded-md border bg-muted/40 px-3 text-sm"
        />
      );
    case 'singleChoice':
    case 'multipleChoice': {
      const options = Array.isArray(props.options) && props.options.length > 0
        ? (props.options as string[])
        : [`${optionPlaceholder} 1`, `${optionPlaceholder} 2`];
      return (
        <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
          {options.map((option, i) => (
            <label key={i} className="flex items-center gap-2">
              <input disabled type={field.type === 'singleChoice' ? 'radio' : 'checkbox'} />
              {option || `${optionPlaceholder} ${i + 1}`}
            </label>
          ))}
        </div>
      );
    }
    case 'dropdown': {
      const options = Array.isArray(props.options) ? (props.options as string[]) : [];
      return (
        <div className="flex h-9 w-full items-center justify-between rounded-md border bg-muted/40 px-3 text-sm text-muted-foreground">
          <span>{options[0] || placeholder}</span>
          <ChevronDown className="size-4" />
        </div>
      );
    }
    case 'shortText':
      return <input disabled className="h-9 w-full rounded-md border bg-muted/40 px-3 text-sm" />;
    case 'starRating':
      return (
        <div className="flex items-center gap-1 text-muted-foreground">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className="size-5" />
          ))}
        </div>
      );
    case 'scaleRating':
      return (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          {[1, 2, 3, 4, 5].map((v) => (
            <span key={v} className="flex size-8 items-center justify-center rounded-full border">
              {v}
            </span>
          ))}
        </div>
      );
    case 'signature': {
      const titleColor = typeof props.titleColor === 'string' ? props.titleColor : '#000000';
      return <div className="h-24 w-full rounded-md border" style={{ borderColor: titleColor }} />;
    }
    case 'upload':
      return (
        <div className="flex w-full flex-col items-center gap-1 rounded-md border bg-muted/20 px-4 py-6 text-center">
          <Inbox className="size-5 text-blue-500" />
        </div>
      );
    default:
      return (
        <div className="flex h-16 w-full items-center justify-center rounded-md border border-dashed text-xs text-muted-foreground">
          {placeholder}
        </div>
      );
  }
}

const SUBTITLE_TYPES = new Set(['shortText', 'longText', 'inputDate', 'starRating', 'scaleRating']);
const TITLE_STYLE_TYPES = new Set(['shortText', 'longText']);
const TABLE_LIKE_TYPES = new Set(['inputTable', 'evaluateImportant', 'options']);
// Types that always take the full row width — they don't get paired side-by-side.
const FULL_ROW_TYPES = new Set<SurveyFieldType>([
  'heading',
  'paragraph',
  'divider',
  'pageBreak',
  'image',
  'video',
  'inputTable',
  'evaluateImportant',
  'options',
]);

function GridPreview({ field }: { field: SurveyField }) {
  const { t } = useTranslation();
  const props = field.props ?? createDefaultProps(field.type);
  const questions = Array.isArray(props.questions) ? (props.questions as string[]) : [];
  const answers = Array.isArray(props.answers) ? (props.answers as string[]) : [];
  const multiple = !!props.multiple;
  const cellShape = multiple ? 'rounded-sm' : 'rounded-full';

  if (field.type === 'evaluateImportant') {
    const first = answers[0] ?? '';
    const last = answers[answers.length - 1] ?? '';
    return (
      <div>
        <div className="mb-1 flex items-center justify-between text-sm font-semibold text-foreground">
          <span>{first}</span>
          <span>{last}</span>
        </div>
        <div className="flex flex-col divide-y rounded-md border">
          {questions.map((question, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-2">
              <span className={cn('size-4 shrink-0 border border-muted-foreground', cellShape)} />
              <span className="flex-1 text-sm">{question || t('surveyBuilder.untitled')}</span>
              <span className={cn('size-4 shrink-0 border border-muted-foreground', cellShape)} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr>
          <th className="w-32 border-b" />
          {answers.map((answer, i) => (
            <th key={i} className="border-b px-2 py-1.5 text-center font-semibold">
              {answer}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {questions.map((question, qIndex) => (
          <tr key={qIndex} className="border-b">
            <td className="bg-muted/40 px-2 py-1.5 text-sm">{question || t('surveyBuilder.untitled')}</td>
            {answers.map((_, aIndex) => (
              <td key={aIndex} className="text-center">
                <span className={cn('inline-block size-4 border border-muted-foreground', cellShape)} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function OptionsPreview({ field }: { field: SurveyField }) {
  const props = field.props ?? createDefaultProps(field.type);
  const tree = Array.isArray(props.tree) ? (props.tree as OptionNode[]) : [];

  return (
    <div className="flex flex-col gap-2">
      {tree.map((node, i) => (
        <div key={i} className="text-sm">
          <p className="font-medium text-foreground">{node.label || `Options ${i + 1}`}</p>
          <ul className="ml-4 list-disc text-muted-foreground">
            {node.children.map((child, j) => (
              <li key={j}>{child}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function FieldCell({ field, compact }: { field: SurveyField; compact: boolean }) {
  const { t } = useTranslation();
  const titleStyle = TITLE_STYLE_TYPES.has(field.type) ? field.titleStyle ?? createDefaultTitleStyle() : null;

  return (
    <div className={cn('grid items-center', compact ? 'grid-cols-[minmax(80px,45%)_1fr] gap-3' : 'grid-cols-2 gap-6')}>
      <div className="flex flex-col justify-center gap-0.5">
        <p
          className="text-sm text-foreground"
          style={
            titleStyle
              ? {
                  fontWeight: titleStyle.bold ? 700 : 400,
                  fontStyle: titleStyle.italic ? 'italic' : 'normal',
                  textDecoration: titleStyle.underline ? 'underline' : 'none',
                }
              : undefined
          }
        >
          {field.label || t('surveyBuilder.untitled')}
          {field.required && <span className="ml-1 text-red-500">*</span>}
        </p>
        {SUBTITLE_TYPES.has(field.type) && field.subtitle && (
          <p className="text-xs text-muted-foreground">{field.subtitle}</p>
        )}
      </div>
      <PreviewControl
        field={field}
        placeholder={t('surveyBuilder.previewPlaceholder')}
        optionPlaceholder={t('surveyBuilder.optionPlaceholder')}
      />
    </div>
  );
}

function FullRowField({ field }: { field: SurveyField }) {
  const { t } = useTranslation();

  if (field.type === 'pageBreak') {
    return (
      <div
        className={cn(
          'flex items-center justify-between px-4 py-3 text-sm font-semibold',
          field.disabled && 'opacity-50',
        )}
      >
        <span aria-hidden>↵</span>
        <span>{t('surveyBuilder.properties.next')} →</span>
      </div>
    );
  }

  if (field.type === 'heading') {
    const heading = field.heading ?? createDefaultHeadingProps();
    return (
      <div className={cn('px-4 py-3', field.disabled && 'opacity-50')} style={{ textAlign: heading.align }}>
        <p
          style={{
            color: heading.titleColor,
            fontSize: heading.fontSize,
            fontWeight: heading.bold ? 700 : 400,
            fontStyle: heading.italic ? 'italic' : 'normal',
            textDecoration: heading.underline ? 'underline' : 'none',
          }}
        >
          {heading.title || t('surveyBuilder.untitled')}
        </p>
        {heading.subtitle && (
          <p className="mt-1 text-sm" style={{ color: heading.subtitleColor }}>
            {heading.subtitle}
          </p>
        )}
      </div>
    );
  }

  if (field.type === 'paragraph') {
    const paragraph = field.paragraph ?? createDefaultParagraphProps();
    return (
      <div className={cn('px-4 py-3', field.disabled && 'opacity-50')} style={{ textAlign: paragraph.align }}>
        <p
          style={{
            color: paragraph.color,
            fontSize: paragraph.fontSize,
            fontWeight: paragraph.bold ? 700 : 400,
            fontStyle: paragraph.italic ? 'italic' : 'normal',
            textDecoration: paragraph.underline ? 'underline' : 'none',
          }}
        >
          {field.label || t('surveyBuilder.untitled')}
        </p>
      </div>
    );
  }

  if (field.type === 'image' || field.type === 'video') {
    const props = field.props ?? createDefaultProps(field.type);
    const width = typeof props.width === 'number' ? props.width : 100;
    const align = (props.align as TextAlign) ?? 'center';
    const justify = align === 'left' ? 'justify-start' : align === 'right' ? 'justify-end' : 'justify-center';
    const Icon = field.type === 'image' ? ImageIcon : VideoIcon;
    return (
      <div className={cn('flex px-4 py-3', justify, field.disabled && 'opacity-50')}>
        <div
          className="flex aspect-video items-center justify-center rounded-lg border bg-muted/30"
          style={{ width: `${width}%` }}
        >
          <Icon className="size-10 text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (TABLE_LIKE_TYPES.has(field.type)) {
    return (
      <div className={cn('px-4 py-3', field.disabled && 'opacity-50')}>
        <p className="mb-2 text-sm font-medium text-foreground">
          {field.label || t('surveyBuilder.untitled')}
          {field.required && <span className="ml-1 text-red-500">*</span>}
        </p>
        {field.subtitle && <p className="mb-2 text-xs text-muted-foreground">{field.subtitle}</p>}
        {field.type === 'options' ? <OptionsPreview field={field} /> : <GridPreview field={field} />}
      </div>
    );
  }

  // A normal pairable field left over on its own (odd count) — show it full-width.
  return (
    <div className={cn('px-4 py-3', field.disabled && 'opacity-50')}>
      <FieldCell field={field} compact={false} />
    </div>
  );
}

type Row = { kind: 'pair'; fields: [SurveyField, SurveyField] } | { kind: 'single'; field: SurveyField };

function buildRows(fields: SurveyField[]): Row[] {
  const rows: Row[] = [];
  let pending: SurveyField | null = null;

  for (const field of fields) {
    if (FULL_ROW_TYPES.has(field.type)) {
      if (pending) {
        rows.push({ kind: 'single', field: pending });
        pending = null;
      }
      rows.push({ kind: 'single', field });
    } else if (pending) {
      rows.push({ kind: 'pair', fields: [pending, field] });
      pending = null;
    } else {
      pending = field;
    }
  }
  if (pending) rows.push({ kind: 'single', field: pending });

  return rows;
}

// Renders the *actual* fields of a survey — used by the list-page Preview
// action (Archive, Survey Bank, ...), as opposed to the Survey Builder's own
// Preview tab, which intentionally shows fixed sample content instead.
export function DynamicFieldsPreview({ fields }: DynamicFieldsPreviewProps) {
  const { t } = useTranslation();

  if (fields.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
        {t('common.noContentToPreview')}
      </div>
    );
  }

  const rows = buildRows(fields);

  return (
    <div className="overflow-hidden rounded-lg border">
      {rows.map((row, index) => {
        const borderTop = index > 0 ? 'border-t' : '';

        if (row.kind === 'single' && row.field.type === 'divider') {
          return <div key={row.field.id} className="border-t" />;
        }

        if (row.kind === 'pair') {
          return (
            <div key={row.fields[0].id} className={cn('grid grid-cols-2 divide-x', borderTop)}>
              {row.fields.map((f) => (
                <div key={f.id} className="px-4 py-3">
                  <FieldCell field={f} compact />
                </div>
              ))}
            </div>
          );
        }

        return (
          <div key={row.field.id} className={borderTop}>
            <FullRowField field={row.field} />
          </div>
        );
      })}
    </div>
  );
}
