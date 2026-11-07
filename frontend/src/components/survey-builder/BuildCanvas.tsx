import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  CalendarDays,
  ChevronDown,
  CornerDownLeft,
  GripVertical,
  Image as ImageIcon,
  Inbox,
  Plus,
  Star,
  Video as VideoIcon,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SURVEY_FIELD_CONFIG } from '@/config/surveyFields';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  createDefaultHeadingProps,
  createDefaultParagraphProps,
  createDefaultProps,
  createDefaultTitleStyle,
  type FieldProps,
  type OptionNode,
  type SurveyField,
  type TextAlign,
} from '@/types/survey';

export const CANVAS_DROPPABLE_ID = 'canvas';

interface BuildCanvasProps {
  fields: SurveyField[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDeselect: () => void;
  onUpdateField: (id: string, patch: Partial<SurveyField>) => void;
  onRemove: (id: string) => void;
  /** Locked survey: fields can still be selected to inspect, but not edited, moved or removed. */
  readOnly?: boolean;
}

function titleStyleToCss(style: { bold: boolean; italic: boolean; underline: boolean }) {
  return {
    fontWeight: style.bold ? 700 : 400,
    fontStyle: style.italic ? 'italic' : 'normal',
    textDecoration: style.underline ? 'underline' : 'none',
  } as const;
}

function stop(e: { stopPropagation: () => void }) {
  e.stopPropagation();
}

function TitleInput({
  value,
  onChange,
  placeholder,
  style,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  style?: React.CSSProperties;
}) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onClick={stop}
      placeholder={placeholder}
      className="w-full border-0 bg-transparent font-medium outline-none placeholder:text-muted-foreground/60"
      style={style}
    />
  );
}

function SubtitleInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { t } = useTranslation();
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onClick={stop}
      placeholder={t('surveyBuilder.properties.enterSubtitle')}
      className="mt-1 w-full border-0 bg-transparent text-sm text-muted-foreground italic outline-none placeholder:text-muted-foreground/60"
    />
  );
}

function DelButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        stop(e);
        onClick();
      }}
      className="shrink-0 text-muted-foreground hover:text-destructive"
    >
      <X className="size-3.5" />
    </button>
  );
}

function AddLink({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        stop(e);
        onClick();
      }}
      className="flex items-center gap-1 self-start text-sm font-medium text-blue-600 hover:text-blue-700"
    >
      <Plus className="size-3.5" />
      {label}
    </button>
  );
}

function ChoiceOptionsEditor({
  field,
  onUpdateField,
}: {
  field: SurveyField;
  onUpdateField: (id: string, patch: Partial<SurveyField>) => void;
}) {
  const { t } = useTranslation();
  const props = field.props ?? createDefaultProps(field.type);
  const options = Array.isArray(props.options) ? (props.options as string[]) : [];
  const shape = field.type === 'singleChoice' ? 'rounded-full' : 'rounded-sm';

  function setOptions(next: string[]) {
    onUpdateField(field.id, { props: { ...props, options: next } });
  }

  return (
    <div className="flex flex-col gap-1.5">
      {options.map((option, index) => (
        <div key={index} className="flex items-center gap-2">
          <span className={cn('size-3.5 shrink-0 border border-muted-foreground', shape)} />
          <input
            value={option}
            onChange={(e) => {
              const next = [...options];
              next[index] = e.target.value;
              setOptions(next);
            }}
            onClick={stop}
            placeholder={`${t('surveyBuilder.optionPlaceholder')} ${index + 1}`}
            className="flex-1 border-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground/60"
          />
          <DelButton
            label={t('surveyBuilder.properties.removeOption')}
            onClick={() => setOptions(options.filter((_, i) => i !== index))}
          />
        </div>
      ))}
      <AddLink label={t('surveyBuilder.properties.addOption')} onClick={() => setOptions([...options, ''])} />
    </div>
  );
}

function MediaContent({ field }: { field: SurveyField }) {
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

function DropdownPreview() {
  return (
    <div className="mt-2 flex h-9 w-full items-center justify-between rounded-md border bg-muted/30 px-3 text-sm text-muted-foreground">
      <span />
      <ChevronDown className="size-4" />
    </div>
  );
}

function GridEditor({
  field,
  variant,
  onUpdateField,
}: {
  field: SurveyField;
  variant: 'table' | 'spectrum';
  onUpdateField: (id: string, patch: Partial<SurveyField>) => void;
}) {
  const { t } = useTranslation();
  const props = field.props ?? createDefaultProps(field.type);
  const questions = Array.isArray(props.questions) ? (props.questions as string[]) : [];
  const answers = Array.isArray(props.answers) ? (props.answers as string[]) : [];
  const multiple = !!props.multiple;

  function update(patch: FieldProps) {
    onUpdateField(field.id, { props: { ...props, ...patch } });
  }

  function setQuestion(index: number, value: string) {
    const next = [...questions];
    next[index] = value;
    update({ questions: next });
  }

  function removeQuestion(index: number) {
    update({ questions: questions.filter((_, i) => i !== index) });
  }

  function setAnswer(index: number, value: string) {
    const next = [...answers];
    next[index] = value;
    update({ answers: next });
  }

  function removeAnswer(index: number) {
    update({ answers: answers.filter((_, i) => i !== index) });
  }

  const cellShape = multiple ? 'rounded-sm' : 'rounded-full';

  if (variant === 'spectrum') {
    const first = answers[0] ?? '';
    const last = answers[answers.length - 1] ?? '';
    return (
      <div>
        <div className="mb-1 flex items-center justify-between text-sm font-semibold">
          <input
            value={first}
            onChange={(e) => setAnswer(0, e.target.value)}
            onClick={stop}
            className="w-1/3 border-0 bg-transparent outline-none"
          />
          <input
            value={last}
            onChange={(e) => setAnswer(answers.length - 1, e.target.value)}
            onClick={stop}
            className="w-1/3 border-0 bg-transparent text-right outline-none"
          />
        </div>
        <div className="flex flex-col divide-y rounded-md border">
          {questions.map((question, qIndex) => (
            <div key={qIndex} className="flex items-center gap-3 px-3 py-2">
              <span className={cn('size-4 shrink-0 border border-muted-foreground', cellShape)} />
              <div className="flex flex-1 items-center gap-2">
                <input
                  value={question}
                  onChange={(e) => setQuestion(qIndex, e.target.value)}
                  onClick={stop}
                  className="flex-1 border-0 bg-transparent text-sm outline-none"
                />
                <DelButton label={t('surveyBuilder.properties.removeRow')} onClick={() => removeQuestion(qIndex)} />
              </div>
              <span className={cn('size-4 shrink-0 border border-muted-foreground', cellShape)} />
            </div>
          ))}
        </div>
        <div className="mt-2">
          <AddLink label={t('surveyBuilder.properties.addRow')} onClick={() => update({ questions: [...questions, ''] })} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <div className="flex-1 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="w-32 border-b" />
              {answers.map((answer, aIndex) => (
                <th key={aIndex} className="border-b px-2 py-1.5 text-center font-semibold">
                  <div className="flex items-center justify-center gap-1">
                    <input
                      value={answer}
                      onChange={(e) => setAnswer(aIndex, e.target.value)}
                      onClick={stop}
                      className="w-full border-0 bg-transparent text-center outline-none"
                    />
                    <DelButton label={t('surveyBuilder.properties.removeColumn')} onClick={() => removeAnswer(aIndex)} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {questions.map((question, qIndex) => (
              <tr key={qIndex} className="border-b">
                <td className="bg-muted/40 px-2 py-1.5">
                  <div className="flex items-center gap-1">
                    <input
                      value={question}
                      onChange={(e) => setQuestion(qIndex, e.target.value)}
                      onClick={stop}
                      className="w-full border-0 bg-transparent text-sm outline-none"
                    />
                    <DelButton label={t('surveyBuilder.properties.removeRow')} onClick={() => removeQuestion(qIndex)} />
                  </div>
                </td>
                {answers.map((_, aIndex) => (
                  <td key={aIndex} className="text-center">
                    <span className={cn('inline-block size-4 border border-muted-foreground', cellShape)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-2">
          <AddLink label={t('surveyBuilder.properties.addRow')} onClick={() => update({ questions: [...questions, ''] })} />
        </div>
      </div>
      <button
        type="button"
        onClick={(e) => {
          stop(e);
          update({ answers: [...answers, ''] });
        }}
        className="flex shrink-0 items-center text-xs font-medium text-blue-600 hover:text-blue-700"
        style={{ writingMode: 'vertical-rl' }}
      >
        + {t('surveyBuilder.properties.addColumn')}
      </button>
    </div>
  );
}

function OptionsTreeEditor({
  field,
  onUpdateField,
}: {
  field: SurveyField;
  onUpdateField: (id: string, patch: Partial<SurveyField>) => void;
}) {
  const { t } = useTranslation();
  const props = field.props ?? createDefaultProps(field.type);
  const tree = Array.isArray(props.tree) ? (props.tree as OptionNode[]) : [];

  function setTree(next: OptionNode[]) {
    onUpdateField(field.id, { props: { ...props, tree: next } });
  }

  return (
    <div className="flex flex-col gap-3">
      {tree.map((node, nodeIndex) => (
        <div key={nodeIndex} className="rounded-md border p-2">
          <div className="mb-2 flex items-center gap-2">
            <input
              value={node.label}
              onChange={(e) => {
                const next = [...tree];
                next[nodeIndex] = { ...node, label: e.target.value };
                setTree(next);
              }}
              onClick={stop}
              placeholder={t('surveyBuilder.properties.enterTitle')}
              className="flex-1 border-0 bg-transparent text-sm font-semibold outline-none"
            />
            <DelButton
              label={t('surveyBuilder.properties.removeOption')}
              onClick={() => setTree(tree.filter((_, i) => i !== nodeIndex))}
            />
          </div>
          <div className="ml-4 flex flex-col gap-1.5">
            {node.children.map((child, childIndex) => (
              <div key={childIndex} className="flex items-center gap-2">
                <input
                  value={child}
                  onChange={(e) => {
                    const nextChildren = [...node.children];
                    nextChildren[childIndex] = e.target.value;
                    const next = [...tree];
                    next[nodeIndex] = { ...node, children: nextChildren };
                    setTree(next);
                  }}
                  onClick={stop}
                  className="flex-1 border-0 bg-transparent text-sm outline-none"
                />
                <DelButton
                  label={t('surveyBuilder.properties.removeSubOption')}
                  onClick={() => {
                    const next = [...tree];
                    next[nodeIndex] = { ...node, children: node.children.filter((_, i) => i !== childIndex) };
                    setTree(next);
                  }}
                />
              </div>
            ))}
            <AddLink
              label={t('surveyBuilder.properties.addSubOption')}
              onClick={() => {
                const next = [...tree];
                next[nodeIndex] = { ...node, children: [...node.children, ''] };
                setTree(next);
              }}
            />
          </div>
        </div>
      ))}
      <AddLink
        label={t('surveyBuilder.properties.addOption')}
        onClick={() => setTree([...tree, { label: '', children: [''] }])}
      />
    </div>
  );
}

function FieldCard({
  field,
  selected,
  onSelect,
  onUpdateField,
  onRemove,
  readOnly,
}: {
  field: SurveyField;
  selected: boolean;
  onSelect: (id: string) => void;
  onUpdateField: (id: string, patch: Partial<SurveyField>) => void;
  onRemove: (id: string) => void;
  readOnly?: boolean;
}) {
  const { t } = useTranslation();
  const config = SURVEY_FIELD_CONFIG[field.type];
  const Icon = config.icon;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: field.id,
    disabled: readOnly,
  });

  const heading = field.heading ?? createDefaultHeadingProps();
  const paragraph = field.paragraph ?? createDefaultParagraphProps();
  const titleStyle = field.titleStyle ?? createDefaultTitleStyle();
  const dateProps = field.props ?? createDefaultProps(field.type);

  function renderContent() {
    switch (field.type) {
      case 'divider':
        return <div className="border-t" />;
      case 'pageBreak':
        return (
          <div className="flex items-center justify-between">
            <CornerDownLeft className="size-4 text-muted-foreground" />
            <span className="flex items-center gap-1 text-sm font-semibold">
              {t('surveyBuilder.properties.next')} <span aria-hidden>→</span>
            </span>
          </div>
        );
      case 'heading':
        return (
          <div style={{ textAlign: heading.align }}>
            <input
              value={heading.title}
              onChange={(e) => onUpdateField(field.id, { heading: { ...heading, title: e.target.value } })}
              onClick={stop}
              placeholder={t('surveyBuilder.properties.enterTitle')}
              className="w-full border-0 bg-transparent outline-none placeholder:text-muted-foreground/60"
              style={{
                color: heading.titleColor,
                fontSize: heading.fontSize,
                textAlign: heading.align,
                ...titleStyleToCss(heading),
              }}
            />
            <input
              value={heading.subtitle}
              onChange={(e) => onUpdateField(field.id, { heading: { ...heading, subtitle: e.target.value } })}
              onClick={stop}
              placeholder={t('surveyBuilder.properties.enterSubtitle')}
              className="mt-1 w-full border-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground/60"
              style={{ color: heading.subtitleColor, textAlign: heading.align }}
            />
          </div>
        );
      case 'paragraph':
        return (
          <input
            value={field.label}
            onChange={(e) => onUpdateField(field.id, { label: e.target.value })}
            onClick={stop}
            placeholder={t(config.labelKey)}
            className="w-full border-0 bg-transparent outline-none placeholder:text-muted-foreground/60"
            style={{
              color: paragraph.color,
              fontSize: paragraph.fontSize,
              textAlign: paragraph.align,
              ...titleStyleToCss(paragraph),
            }}
          />
        );
      case 'shortText':
      case 'longText':
        return (
          <div>
            <TitleInput
              value={field.label}
              onChange={(v) => onUpdateField(field.id, { label: v })}
              placeholder={t(config.labelKey)}
              style={titleStyleToCss(titleStyle)}
            />
            <div className={field.type === 'shortText' ? 'mt-2 h-9 w-full rounded-md border bg-muted/30' : 'mt-2 h-20 w-full rounded-md border bg-muted/30'} />
            <SubtitleInput value={field.subtitle ?? ''} onChange={(v) => onUpdateField(field.id, { subtitle: v })} />
          </div>
        );
      case 'inputDate':
        return (
          <div>
            <TitleInput
              value={field.label}
              onChange={(v) => onUpdateField(field.id, { label: v })}
              placeholder={t(config.labelKey)}
            />
            <div className="mt-2 flex h-9 w-full items-center justify-between rounded-md border bg-muted/30 px-3 text-sm text-muted-foreground">
              {dateProps.time ? t('surveyBuilder.selectDateTime') : t('surveyBuilder.selectDate')}
              <CalendarDays className="size-4 shrink-0" />
            </div>
            <SubtitleInput value={field.subtitle ?? ''} onChange={(v) => onUpdateField(field.id, { subtitle: v })} />
          </div>
        );
      case 'singleChoice':
      case 'multipleChoice':
        return (
          <div>
            <TitleInput
              value={field.label}
              onChange={(v) => onUpdateField(field.id, { label: v })}
              placeholder={t(config.labelKey)}
              style={{ marginBottom: 8 }}
            />
            <ChoiceOptionsEditor field={field} onUpdateField={onUpdateField} />
          </div>
        );
      case 'dropdown':
        return (
          <div>
            <TitleInput
              value={field.label}
              onChange={(v) => onUpdateField(field.id, { label: v })}
              placeholder={t(config.labelKey)}
            />
            <DropdownPreview />
          </div>
        );
      case 'image':
      case 'video':
        return <MediaContent field={field} />;
      case 'inputTable':
      case 'evaluateImportant':
        return (
          <div>
            <TitleInput
              value={field.label}
              onChange={(v) => onUpdateField(field.id, { label: v })}
              placeholder={t(config.labelKey)}
              style={{ marginBottom: 8 }}
            />
            <GridEditor
              field={field}
              variant={field.type === 'inputTable' ? 'table' : 'spectrum'}
              onUpdateField={onUpdateField}
            />
          </div>
        );
      case 'starRating':
        return (
          <div>
            <TitleInput
              value={field.label}
              onChange={(v) => onUpdateField(field.id, { label: v })}
              placeholder={t(config.labelKey)}
            />
            <div className="mt-2 flex items-center gap-1 text-muted-foreground">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="size-6" />
              ))}
            </div>
            <SubtitleInput value={field.subtitle ?? ''} onChange={(v) => onUpdateField(field.id, { subtitle: v })} />
          </div>
        );
      case 'scaleRating':
        return (
          <div>
            <TitleInput
              value={field.label}
              onChange={(v) => onUpdateField(field.id, { label: v })}
              placeholder={t(config.labelKey)}
            />
            <div className="mt-2 flex items-center gap-2 text-muted-foreground">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className="flex size-8 items-center justify-center rounded-full border">
                  {n}
                </span>
              ))}
            </div>
            <SubtitleInput value={field.subtitle ?? ''} onChange={(v) => onUpdateField(field.id, { subtitle: v })} />
          </div>
        );
      case 'signature': {
        const titleColor = typeof dateProps.titleColor === 'string' ? dateProps.titleColor : '#000000';
        return (
          <div>
            <TitleInput
              value={field.label}
              onChange={(v) => onUpdateField(field.id, { label: v })}
              placeholder={t(config.labelKey)}
              style={{ color: titleColor }}
            />
            <div className="relative mt-2 h-32 w-full rounded-md border">
              <div className="absolute bottom-2 left-2 flex gap-2">
                <span className="rounded border px-2 py-1 text-xs text-muted-foreground">
                  {t('surveyBuilder.properties.clear')}
                </span>
                <span className="rounded border px-2 py-1 text-xs text-muted-foreground">Save</span>
              </div>
            </div>
          </div>
        );
      }
      case 'upload':
        return (
          <div>
            <TitleInput
              value={field.label}
              onChange={(v) => onUpdateField(field.id, { label: v })}
              placeholder={t(config.labelKey)}
            />
            <div className="mt-2 flex flex-col items-center gap-1 rounded-md border bg-muted/20 px-4 py-8 text-center">
              <Inbox className="mb-1 size-6 text-blue-500" />
              <p className="text-sm">{t('surveyBuilder.properties.uploadDropzoneTitle')}</p>
              <p className="text-xs text-muted-foreground">{t('surveyBuilder.properties.uploadDropzoneHint')}</p>
            </div>
          </div>
        );
      case 'options':
        return (
          <div>
            <TitleInput
              value={field.label}
              onChange={(v) => onUpdateField(field.id, { label: v })}
              placeholder={t(config.labelKey)}
              style={{ marginBottom: 8 }}
            />
            <OptionsTreeEditor field={field} onUpdateField={onUpdateField} />
          </div>
        );
      default:
        return (
          <Input
            value={field.label}
            onChange={(e) => onUpdateField(field.id, { label: e.target.value })}
            onClick={stop}
            placeholder={t(config.labelKey)}
            className="h-9 text-sm"
          />
        );
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      onClick={() => onSelect(field.id)}
      className={cn(
        'cursor-pointer rounded-xl border bg-background p-4 shadow-sm transition-colors',
        isDragging && 'opacity-40',
        selected ? 'border-blue-500 ring-2 ring-blue-500/20' : 'hover:border-muted-foreground/30',
        field.disabled && 'opacity-50',
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-lg font-semibold">
          {!readOnly && (
            <button
              type="button"
              onClick={stop}
              className="cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
              {...attributes}
              {...listeners}
            >
              <GripVertical className="size-4" />
            </button>
          )}
          <Icon className="size-4 shrink-0 text-muted-foreground" />
          {t(config.labelKey)}
        </div>
        {!readOnly && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('surveyBuilder.remove')}
            onClick={(e) => {
              stop(e);
              onRemove(field.id);
            }}
          >
            <X className="size-4" />
          </Button>
        )}
      </div>

      {/* A disabled fieldset disables every input / button inside the card at once. */}
      <fieldset disabled={readOnly} className="min-w-0">
        {renderContent()}
      </fieldset>
    </div>
  );
}

export function BuildCanvas({
  fields,
  selectedId,
  onSelect,
  onDeselect,
  onUpdateField,
  onRemove,
  readOnly,
}: BuildCanvasProps) {
  const { t } = useTranslation();
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_DROPPABLE_ID });

  return (
    <div
      ref={setNodeRef}
      onClick={(e) => {
        if (e.target === e.currentTarget) onDeselect();
      }}
      className={cn(
        // One question per row, the same as the fill-out page respondents see.
        'flex flex-1 flex-col gap-3 overflow-y-auto rounded-lg border border-dashed p-4 transition-colors',
        isOver && 'border-blue-400 bg-blue-50/50',
      )}
    >
      {fields.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-center text-sm text-muted-foreground">
          {t('surveyBuilder.emptyCanvas')}
        </div>
      ) : (
        <SortableContext items={fields.map((f) => f.id)} strategy={verticalListSortingStrategy}>
          {fields.map((field) => (
            <FieldCard
              key={field.id}
              field={field}
              selected={field.id === selectedId}
              onSelect={onSelect}
              onUpdateField={onUpdateField}
              onRemove={onRemove}
              readOnly={readOnly}
            />
          ))}
        </SortableContext>
      )}
    </div>
  );
}
