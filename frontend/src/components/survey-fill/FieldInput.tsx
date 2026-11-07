import {
  Eraser,
  Image as ImageIcon,
  Inbox,
  Loader2,
  Paperclip,
  Star,
  TriangleAlert,
  Video as VideoIcon,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  DISPLAY_ONLY_TYPES,
  formatFileSize,
  MAX_FILES_PER_FIELD,
  MAX_UPLOAD_BYTES,
  stringList,
  tableRowKey,
  uploadProblem,
  type AnswerValue,
  type UploadedFile,
} from '@/lib/surveyAnswers';
import { cn } from '@/lib/utils';
import {
  createDefaultHeadingProps,
  createDefaultParagraphProps,
  createDefaultProps,
  type OptionNode,
  type SurveyField,
  type SurveyFieldType,
  type TextAlign,
} from '@/types/survey';

const TITLE_STYLE_TYPES = new Set<SurveyFieldType>(['shortText', 'longText']);

/** Sets a field's answer — a value, or an updater (uploads finish asynchronously). */
type FieldChange = (value: AnswerValue | ((prev: AnswerValue) => AnswerValue)) => void;

const inputClass =
  'w-full rounded-lg border bg-background px-3 text-sm outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';

function ChoiceList({
  name,
  options,
  multiple,
  value,
  onChange,
}: {
  name: string;
  options: string[];
  multiple: boolean;
  value: AnswerValue;
  onChange: (value: AnswerValue) => void;
}) {
  const selected = multiple ? stringList(value) : typeof value === 'string' ? [value] : [];
  return (
    <div className="flex flex-col gap-2">
      {options.map((option, i) => (
        <label
          key={i}
          className={cn(
            'flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors hover:bg-muted/50',
            selected.includes(option) && 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30',
          )}
        >
          <input
            type={multiple ? 'checkbox' : 'radio'}
            name={name}
            checked={selected.includes(option)}
            onChange={(e) => {
              if (!multiple) return onChange(option);
              onChange(e.target.checked ? [...selected, option] : selected.filter((o) => o !== option));
            }}
            className="size-4 accent-blue-600"
          />
          {option}
        </label>
      ))}
    </div>
  );
}

function RatingInput({ kind, value, onChange }: { kind: 'star' | 'scale'; value: AnswerValue; onChange: (v: number) => void }) {
  const current = typeof value === 'number' ? value : 0;
  return (
    <div className="flex items-center gap-2">
      {[1, 2, 3, 4, 5].map((v) =>
        kind === 'star' ? (
          <button key={v} type="button" onClick={() => onChange(v)} aria-label={`${v}`}>
            <Star
              className={cn('size-7 transition-colors', v <= current ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground')}
            />
          </button>
        ) : (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            className={cn(
              'flex size-10 items-center justify-center rounded-full border text-sm font-medium transition-colors',
              v === current ? 'border-blue-600 bg-blue-600 text-white' : 'hover:bg-muted',
            )}
          >
            {v}
          </button>
        ),
      )}
    </div>
  );
}

function TableInput({
  field,
  value,
  onChange,
}: {
  field: SurveyField;
  value: AnswerValue;
  onChange: (value: AnswerValue) => void;
}) {
  const props = field.props ?? createDefaultProps(field.type);
  const questions = stringList(props.questions);
  const answers = stringList(props.answers);
  const multiple = !!props.multiple;
  const current = (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<
    string,
    string | string[]
  >;

  function toggle(key: string, answer: string, checked: boolean) {
    const cell = current[key];
    const next = multiple
      ? checked
        ? [...stringList(cell), answer]
        : stringList(cell).filter((a) => a !== answer)
      : answer;
    onChange({ ...current, [key]: next });
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="border-b" />
            {answers.map((answer, i) => (
              <th key={i} className="border-b px-2 py-2 text-center font-semibold">
                {answer}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {questions.map((question, qIndex) => {
            const key = tableRowKey(question, qIndex);
            const cell = current[key];
            return (
              <tr key={qIndex} className="border-b">
                <td className="bg-muted/40 px-3 py-2">{question}</td>
                {answers.map((answer, aIndex) => (
                  <td key={aIndex} className="px-2 py-2 text-center">
                    <input
                      type={multiple ? 'checkbox' : 'radio'}
                      name={`${field.id}-${qIndex}`}
                      checked={multiple ? stringList(cell).includes(answer) : cell === answer}
                      onChange={(e) => toggle(key, answer, e.target.checked)}
                      className="size-4 accent-blue-600"
                    />
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// Pick which question is the most / least important (the first and last
// answer labels become the two columns).
function EvaluateInput({
  field,
  value,
  onChange,
}: {
  field: SurveyField;
  value: AnswerValue;
  onChange: (value: AnswerValue) => void;
}) {
  const props = field.props ?? createDefaultProps(field.type);
  const questions = stringList(props.questions);
  const answers = stringList(props.answers);
  const multiple = !!props.multiple;
  const first = answers[0] ?? '';
  const last = answers[answers.length - 1] ?? '';
  const current = (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<
    string,
    string | string[]
  >;

  function control(column: string, question: string) {
    const cell = current[column];
    return (
      <input
        type={multiple ? 'checkbox' : 'radio'}
        name={`${field.id}-${column}`}
        checked={multiple ? stringList(cell).includes(question) : cell === question}
        onChange={(e) => {
          const next = multiple
            ? e.target.checked
              ? [...stringList(cell), question]
              : stringList(cell).filter((q) => q !== question)
            : question;
          onChange({ ...current, [column]: next });
        }}
        className="size-4 shrink-0 accent-blue-600"
      />
    );
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm font-semibold">
        <span>{first}</span>
        <span>{last}</span>
      </div>
      <div className="flex flex-col divide-y rounded-lg border">
        {questions.map((question, i) => (
          <div key={i} className="flex items-center gap-3 px-3 py-2.5">
            {control(first, question)}
            <span className="flex-1 text-sm">{question}</span>
            {control(last, question)}
          </div>
        ))}
      </div>
    </div>
  );
}

function OptionsInput({
  field,
  value,
  onChange,
}: {
  field: SurveyField;
  value: AnswerValue;
  onChange: (value: AnswerValue) => void;
}) {
  const { t } = useTranslation();
  const props = field.props ?? createDefaultProps(field.type);
  const tree = (Array.isArray(props.tree) ? (props.tree as OptionNode[]) : []).filter((n) => n.label);
  const current = (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, string>;
  const node = tree.find((n) => n.label === current.option);
  const children = node?.children.filter(Boolean) ?? [];

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <select
        value={current.option ?? ''}
        onChange={(e) => onChange(e.target.value ? { option: e.target.value } : undefined)}
        className={cn(inputClass, 'h-10')}
      >
        <option value="">{t('fill.selectPlaceholder')}</option>
        {tree.map((n, i) => (
          <option key={i} value={n.label}>
            {n.label}
          </option>
        ))}
      </select>
      {children.length > 0 && (
        <select
          value={current.subOption ?? ''}
          onChange={(e) => onChange({ option: current.option, subOption: e.target.value })}
          className={cn(inputClass, 'h-10')}
        >
          <option value="">{t('fill.selectPlaceholder')}</option>
          {children.map((child, i) => (
            <option key={i} value={child}>
              {child}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

function SignatureInput({ value, onChange, color }: { value: AnswerValue; onChange: (v: AnswerValue) => void; color: string }) {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function start(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const { x, y } = point(e);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    const { x, y } = point(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function end() {
    if (!drawing.current) return;
    drawing.current = false;
    const canvas = canvasRef.current;
    if (canvas) onChange(canvas.toDataURL('image/png'));
  }

  function clear() {
    const canvas = canvasRef.current;
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    onChange(undefined);
  }

  return (
    <div className="flex flex-col gap-2">
      <canvas
        ref={canvasRef}
        width={600}
        height={200}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
        className="h-40 w-full touch-none rounded-lg border bg-white"
        style={{ borderColor: color }}
      />
      <button
        type="button"
        onClick={clear}
        disabled={!value}
        className="flex items-center gap-1.5 self-end text-xs text-muted-foreground hover:text-foreground disabled:opacity-40"
      >
        <Eraser className="size-3.5" />
        {t('fill.clearSignature')}
      </button>
    </div>
  );
}

interface PendingUpload {
  key: string;
  name: string;
  error?: string;
}

// Files upload to the server as soon as they are picked; the field's answer is
// the list of stored files (their metadata), sent with the rest on submit.
function UploadInput({
  value,
  onChange,
  onUpload,
}: {
  value: AnswerValue;
  onChange: FieldChange;
  onUpload: (file: File) => Promise<UploadedFile>;
}) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [dragging, setDragging] = useState(false);
  const files = Array.isArray(value) ? (value as UploadedFile[]).filter((f) => typeof f === 'object') : [];
  const uploading = pending.filter((p) => !p.error).length;

  function addFiles(list: FileList | null) {
    if (!list) return;
    let room = MAX_FILES_PER_FIELD - files.length - uploading;
    for (const file of Array.from(list)) {
      const key = `${file.name}-${file.size}-${Math.random()}`;
      const problem = room <= 0 ? 'tooMany' : uploadProblem(file);
      if (problem) {
        setPending((prev) => [
          ...prev,
          { key, name: file.name, error: t(`fill.upload.${problem}`, { max: MAX_FILES_PER_FIELD }) },
        ]);
        continue;
      }
      room -= 1;
      setPending((prev) => [...prev, { key, name: file.name }]);
      onUpload(file)
        .then((uploaded) => {
          onChange((prev) => [...(Array.isArray(prev) ? (prev as UploadedFile[]) : []), uploaded]);
          setPending((prev) => prev.filter((p) => p.key !== key));
        })
        .catch((error: unknown) => {
          const message = error instanceof Error ? error.message : t('fill.upload.failed');
          setPending((prev) => prev.map((p) => (p.key === key ? { ...p, error: message } : p)));
        });
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cn(
          'flex w-full flex-col items-center gap-1 rounded-lg border border-dashed bg-muted/20 px-4 py-6 text-center transition-colors hover:bg-muted/40',
          dragging && 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30',
        )}
      >
        <Inbox className="size-6 text-blue-500" />
        <span className="text-sm font-medium">{t('fill.upload.drop')}</span>
        <span className="text-xs text-muted-foreground">
          {t('fill.upload.hint', { size: formatFileSize(MAX_UPLOAD_BYTES), max: MAX_FILES_PER_FIELD })}
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = ''; // allow picking the same file again
        }}
      />

      {(files.length > 0 || pending.length > 0) && (
        <ul className="flex flex-col divide-y rounded-lg border text-sm">
          {files.map((file) => (
            <li key={file.fileId} className="flex items-center gap-2 px-3 py-2">
              <Paperclip className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{formatFileSize(file.size)}</span>
              <button
                type="button"
                aria-label={t('fill.upload.remove')}
                onClick={() =>
                  onChange((prev) =>
                    (Array.isArray(prev) ? (prev as UploadedFile[]) : []).filter((f) => f.fileId !== file.fileId),
                  )
                }
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
          {pending.map((item) => (
            <li key={item.key} className="flex items-center gap-2 px-3 py-2">
              {item.error ? (
                <TriangleAlert className="size-4 shrink-0 text-red-500" />
              ) : (
                <Loader2 className="size-4 shrink-0 animate-spin text-blue-500" />
              )}
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              {item.error ? (
                <>
                  <span className="shrink-0 text-xs text-red-600">{item.error}</span>
                  <button
                    type="button"
                    aria-label={t('fill.upload.remove')}
                    onClick={() => setPending((prev) => prev.filter((p) => p.key !== item.key))}
                    className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                </>
              ) : (
                <span className="shrink-0 text-xs text-muted-foreground">{t('fill.upload.uploading')}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Control({
  field,
  value,
  onChange,
  onUpload,
}: {
  field: SurveyField;
  value: AnswerValue;
  onChange: FieldChange;
  onUpload: (file: File) => Promise<UploadedFile>;
}) {
  const { t } = useTranslation();
  const props = field.props ?? createDefaultProps(field.type);
  const text = typeof value === 'string' ? value : '';

  switch (field.type) {
    case 'shortText':
      return <input value={text} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, 'h-10')} />;
    case 'longText':
      return (
        <textarea value={text} onChange={(e) => onChange(e.target.value)} rows={4} className={cn(inputClass, 'py-2')} />
      );
    case 'inputDate':
      return (
        <input
          type={props.time ? 'datetime-local' : 'date'}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          className={cn(inputClass, 'h-10')}
        />
      );
    case 'singleChoice':
    case 'multipleChoice':
      return (
        <ChoiceList
          name={field.id}
          options={stringList(props.options).filter(Boolean)}
          multiple={field.type === 'multipleChoice'}
          value={value}
          onChange={onChange}
        />
      );
    case 'dropdown':
      return (
        <select value={text} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, 'h-10')}>
          <option value="">{t('fill.selectPlaceholder')}</option>
          {stringList(props.options)
            .filter(Boolean)
            .map((option, i) => (
              <option key={i} value={option}>
                {option}
              </option>
            ))}
        </select>
      );
    case 'starRating':
      return <RatingInput kind="star" value={value} onChange={onChange} />;
    case 'scaleRating':
      return <RatingInput kind="scale" value={value} onChange={onChange} />;
    case 'inputTable':
      return <TableInput field={field} value={value} onChange={onChange} />;
    case 'evaluateImportant':
      return <EvaluateInput field={field} value={value} onChange={onChange} />;
    case 'options':
      return <OptionsInput field={field} value={value} onChange={onChange} />;
    case 'signature':
      return (
        <SignatureInput
          value={value}
          onChange={onChange}
          color={typeof props.titleColor === 'string' ? props.titleColor : '#000000'}
        />
      );
    case 'upload':
      return <UploadInput value={value} onChange={onChange} onUpload={onUpload} />;
    default:
      return null;
  }
}

/** Display-only fields: heading, paragraph, image, video, divider. */
function DisplayField({ field }: { field: SurveyField }) {
  if (field.type === 'divider') return <hr />;

  if (field.type === 'heading') {
    const heading = field.heading ?? createDefaultHeadingProps();
    return (
      <div style={{ textAlign: heading.align }}>
        <p
          style={{
            color: heading.titleColor,
            fontSize: heading.fontSize,
            fontWeight: heading.bold ? 700 : 400,
            fontStyle: heading.italic ? 'italic' : 'normal',
            textDecoration: heading.underline ? 'underline' : 'none',
          }}
        >
          {heading.title}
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
      <p
        className="whitespace-pre-line"
        style={{
          textAlign: paragraph.align,
          color: paragraph.color,
          fontSize: paragraph.fontSize,
          fontWeight: paragraph.bold ? 700 : 400,
          fontStyle: paragraph.italic ? 'italic' : 'normal',
          textDecoration: paragraph.underline ? 'underline' : 'none',
        }}
      >
        {field.label}
      </p>
    );
  }

  if (field.type === 'image' || field.type === 'video') {
    const props = field.props ?? createDefaultProps(field.type);
    const width = typeof props.width === 'number' ? props.width : 100;
    const align = (props.align as TextAlign) ?? 'center';
    const justify = align === 'left' ? 'justify-start' : align === 'right' ? 'justify-end' : 'justify-center';
    const Icon = field.type === 'image' ? ImageIcon : VideoIcon;
    return (
      <div className={cn('flex', justify)}>
        <div
          className="flex aspect-video items-center justify-center rounded-lg border bg-muted/30"
          style={{ width: `${width}%` }}
        >
          <Icon className="size-10 text-muted-foreground" />
        </div>
      </div>
    );
  }

  return null;
}

interface FieldInputProps {
  field: SurveyField;
  number?: number;
  value: AnswerValue;
  onChange: FieldChange;
  /** Stores one file on the server (upload fields only). */
  onUpload: (file: File) => Promise<UploadedFile>;
  invalid?: boolean;
  /** Card background classes (see-through when the form is "transparent"). */
  surface?: string;
  /** Put display-only fields on a card too (needed over a background image). */
  framed?: boolean;
}

/** One survey field on the respondent fill-out page. */
export function FieldInput({
  field,
  number,
  value,
  onChange,
  onUpload,
  invalid,
  surface = 'bg-background',
  framed = false,
}: FieldInputProps) {
  const { t } = useTranslation();

  if (DISPLAY_ONLY_TYPES.has(field.type)) {
    return framed && field.type !== 'divider' ? (
      <div className={cn('rounded-xl border p-4', surface)}>
        <DisplayField field={field} />
      </div>
    ) : (
      <DisplayField field={field} />
    );
  }

  const titleStyle = TITLE_STYLE_TYPES.has(field.type) ? field.titleStyle : undefined;

  return (
    <div
      id={`field-${field.id}`}
      className={cn(
        'flex flex-col gap-3 rounded-xl border p-4 transition-colors',
        invalid ? 'border-red-400 bg-red-50/90 dark:bg-red-950/60' : surface,
      )}
    >
      <div>
        <p
          className="text-sm font-medium text-foreground"
          style={
            titleStyle
              ? {
                  fontWeight: titleStyle.bold ? 700 : 500,
                  fontStyle: titleStyle.italic ? 'italic' : 'normal',
                  textDecoration: titleStyle.underline ? 'underline' : 'none',
                }
              : undefined
          }
        >
          {number !== undefined && <span className="mr-1 text-muted-foreground">{number}.</span>}
          {field.label || t('surveyBuilder.untitled')}
          {field.required && <span className="ml-1 text-red-500">*</span>}
        </p>
        {field.subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{field.subtitle}</p>}
      </div>
      <Control field={field} value={value} onChange={onChange} onUpload={onUpload} />
      {invalid && <p className="text-xs text-red-600">{t('fill.requiredError')}</p>}
    </div>
  );
}
