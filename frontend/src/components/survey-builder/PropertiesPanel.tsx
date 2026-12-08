import { Loader2, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SURVEY_FIELD_CONFIG } from '@/config/surveyFields';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import { MAX_MEDIA_BYTES, MEDIA_ACCEPT, mediaSrc, type MediaKind } from '@/lib/surveyMedia';
import { cn } from '@/lib/utils';
import { uploadMedia } from '@/services/survey.service';
import { AutoText } from './AutoText';
import {
  createDefaultHeadingProps,
  createDefaultParagraphProps,
  createDefaultProps,
  createDefaultTitleStyle,
  type FieldProps,
  type HeadingProps,
  type ParagraphProps,
  type SurveyField,
  type TextAlign,
  type TitleStyle,
} from '@/types/survey';

interface PropertiesPanelProps {
  field: SurveyField;
  onChange: (field: SurveyField) => void;
  onClose: () => void;
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex items-center rounded-lg bg-muted p-1 text-sm">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'flex-1 rounded-md px-2 py-1.5 font-medium transition-colors',
            value === option.value ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function ColorField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="size-6 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
      />
      <span className="text-sm text-muted-foreground">{value.toUpperCase()}</span>
    </div>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <label className="mt-4 mb-1 block text-sm font-semibold first:mt-0">{children}</label>;
}

function TitleStyleFields({
  style,
  onChange,
  order = ['weight', 'style', 'decoration'],
}: {
  style: TitleStyle;
  onChange: (patch: Partial<TitleStyle>) => void;
  order?: ('weight' | 'style' | 'decoration')[];
}) {
  const { t } = useTranslation();

  const weight = (
    <div key="weight">
      <FieldLabel>{t('surveyBuilder.properties.fontWeight')}</FieldLabel>
      <Segmented<'bold' | 'normal'>
        value={style.bold ? 'bold' : 'normal'}
        onChange={(v) => onChange({ bold: v === 'bold' })}
        options={[
          { value: 'bold', label: t('surveyBuilder.properties.bold') },
          { value: 'normal', label: t('surveyBuilder.properties.normal') },
        ]}
      />
    </div>
  );

  const italic = (
    <div key="style">
      <FieldLabel>{t('surveyBuilder.properties.fontStyle')}</FieldLabel>
      <Segmented<'italic' | 'normal'>
        value={style.italic ? 'italic' : 'normal'}
        onChange={(v) => onChange({ italic: v === 'italic' })}
        options={[
          { value: 'italic', label: t('surveyBuilder.properties.italic') },
          { value: 'normal', label: t('surveyBuilder.properties.normal') },
        ]}
      />
    </div>
  );

  const decoration = (
    <div key="decoration">
      <FieldLabel>{t('surveyBuilder.properties.textDecoration')}</FieldLabel>
      <Segmented<'underline' | 'normal'>
        value={style.underline ? 'underline' : 'normal'}
        onChange={(v) => onChange({ underline: v === 'underline' })}
        options={[
          { value: 'underline', label: t('surveyBuilder.properties.underline') },
          { value: 'normal', label: t('surveyBuilder.properties.normal') },
        ]}
      />
    </div>
  );

  const map = { weight, style: italic, decoration };
  return <>{order.map((key) => map[key])}</>;
}

function PanelTitle({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <span className="text-sm font-bold tracking-tight">{title}</span>
      <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
        <X className="size-4" />
      </button>
    </div>
  );
}

function PanelActions({
  disabled,
  onClear,
  onToggleDisabled,
}: {
  disabled: boolean;
  onClear?: () => void;
  onToggleDisabled: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="mt-6 flex flex-col gap-2">
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className="rounded-lg bg-red-500 py-2 text-sm font-semibold text-white hover:bg-red-600"
        >
          {t('surveyBuilder.properties.clear')}
        </button>
      )}
      <button
        type="button"
        onClick={onToggleDisabled}
        className="rounded-lg border py-2 text-sm font-medium hover:bg-muted"
      >
        {t(disabled ? 'surveyBuilder.properties.enable' : 'surveyBuilder.properties.disable')}
      </button>
    </div>
  );
}

function PanelShell({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="flex-1 overflow-y-auto p-4">
      <PanelTitle title={title} onClose={onClose} />
      {children}
    </div>
  );
}

function RequiredField({ required, onChange }: { required: boolean; onChange: (value: boolean) => void }) {
  const { t } = useTranslation();
  return (
    <>
      <FieldLabel>{t('surveyBuilder.properties.required')}</FieldLabel>
      <Segmented<'yes' | 'no'>
        value={required ? 'yes' : 'no'}
        onChange={(v) => onChange(v === 'yes')}
        options={[
          { value: 'yes', label: t('surveyBuilder.properties.yes') },
          { value: 'no', label: t('surveyBuilder.properties.no') },
        ]}
      />
    </>
  );
}

function HeadingPanel({
  field,
  heading,
  onChange,
  onClose,
}: {
  field: SurveyField;
  heading: HeadingProps;
  onChange: (field: SurveyField) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  function update(patch: Partial<HeadingProps>) {
    onChange({ ...field, heading: { ...heading, ...patch } });
  }

  return (
    <PanelShell title={t(SURVEY_FIELD_CONFIG.heading.labelKey)} onClose={onClose}>
      <FieldLabel>{t('surveyBuilder.properties.enterTitle')}</FieldLabel>
      <Input
        value={heading.title}
        onChange={(e) => update({ title: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterTitle')}
      />

      <FieldLabel>{t('surveyBuilder.properties.enterSubtitle')}</FieldLabel>
      <Input
        value={heading.subtitle}
        onChange={(e) => update({ subtitle: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterSubtitle')}
      />

      <FieldLabel>{t('surveyBuilder.properties.alignText')}</FieldLabel>
      <Segmented<TextAlign>
        value={heading.align}
        onChange={(align) => update({ align })}
        options={[
          { value: 'left', label: t('surveyBuilder.properties.left') },
          { value: 'center', label: t('surveyBuilder.properties.center') },
          { value: 'right', label: t('surveyBuilder.properties.right') },
        ]}
      />

      <FieldLabel>{t('surveyBuilder.properties.titleColor')}</FieldLabel>
      <ColorField value={heading.titleColor} onChange={(titleColor) => update({ titleColor })} />

      <FieldLabel>{t('surveyBuilder.properties.subtitleColor')}</FieldLabel>
      <ColorField value={heading.subtitleColor} onChange={(subtitleColor) => update({ subtitleColor })} />

      <FieldLabel>{t('surveyBuilder.properties.fontSize')}</FieldLabel>
      <Input
        type="number"
        min={10}
        max={72}
        value={heading.fontSize}
        onChange={(e) => update({ fontSize: Number(e.target.value) || heading.fontSize })}
      />

      <TitleStyleFields style={heading} onChange={update} order={['weight', 'style', 'decoration']} />

      <PanelActions
        disabled={!!field.disabled}
        onClear={() => onChange({ ...field, heading: createDefaultHeadingProps() })}
        onToggleDisabled={() => onChange({ ...field, disabled: !field.disabled })}
      />
    </PanelShell>
  );
}

function ParagraphPanel({
  field,
  paragraph,
  onChange,
  onClose,
}: {
  field: SurveyField;
  paragraph: ParagraphProps;
  onChange: (field: SurveyField) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  function update(patch: Partial<ParagraphProps>) {
    onChange({ ...field, paragraph: { ...paragraph, ...patch } });
  }

  return (
    <PanelShell title={t(SURVEY_FIELD_CONFIG.paragraph.labelKey)} onClose={onClose}>
      <FieldLabel>{t('surveyBuilder.properties.enterTitle')}</FieldLabel>
      {/* Paragraph text may span several lines (Enter = new line). */}
      <AutoText
        multiline
        value={field.label}
        onChange={(e) => onChange({ ...field, label: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterTitle')}
        className="max-h-60 min-h-20 w-full min-w-0 overflow-y-auto! rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
      />

      <FieldLabel>{t('surveyBuilder.properties.alignText')}</FieldLabel>
      <Segmented<TextAlign>
        value={paragraph.align}
        onChange={(align) => update({ align })}
        options={[
          { value: 'left', label: t('surveyBuilder.properties.left') },
          { value: 'center', label: t('surveyBuilder.properties.center') },
          { value: 'right', label: t('surveyBuilder.properties.right') },
        ]}
      />

      <FieldLabel>{t('surveyBuilder.properties.fontSize')}</FieldLabel>
      <Input
        type="number"
        min={10}
        max={48}
        value={paragraph.fontSize}
        onChange={(e) => update({ fontSize: Number(e.target.value) || paragraph.fontSize })}
      />

      <FieldLabel>{t('surveyBuilder.properties.titleColor')}</FieldLabel>
      <ColorField value={paragraph.color} onChange={(color) => update({ color })} />

      <TitleStyleFields style={paragraph} onChange={update} order={['style', 'weight', 'decoration']} />

      <PanelActions
        disabled={!!field.disabled}
        onClear={() => onChange({ ...field, label: '', paragraph: createDefaultParagraphProps() })}
        onToggleDisabled={() => onChange({ ...field, disabled: !field.disabled })}
      />
    </PanelShell>
  );
}

// Short Text / Long Text: title + subtitle + text decoration, no
// placeholder/maxLength/rows — matches the reference tool's own panel.
function TextQuestionPanel({
  field,
  onChange,
  onClose,
}: {
  field: SurveyField;
  onChange: (field: SurveyField) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const config = SURVEY_FIELD_CONFIG[field.type];
  const titleStyle = field.titleStyle ?? createDefaultTitleStyle();

  return (
    <PanelShell title={t(config.labelKey)} onClose={onClose}>
      <FieldLabel>{t('surveyBuilder.properties.enterTitle')}</FieldLabel>
      <Input
        value={field.label}
        onChange={(e) => onChange({ ...field, label: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterTitle')}
      />

      <FieldLabel>{t('surveyBuilder.properties.enterSubtitle')}</FieldLabel>
      <Input
        value={field.subtitle ?? ''}
        onChange={(e) => onChange({ ...field, subtitle: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterSubtitle')}
      />

      <TitleStyleFields
        style={titleStyle}
        onChange={(patch) => onChange({ ...field, titleStyle: { ...titleStyle, ...patch } })}
        order={['weight', 'style', 'decoration']}
      />

      <RequiredField required={!!field.required} onChange={(required) => onChange({ ...field, required })} />

      <PanelActions
        disabled={!!field.disabled}
        onClear={() => onChange({ ...field, label: '', subtitle: '', titleStyle: createDefaultTitleStyle() })}
        onToggleDisabled={() => onChange({ ...field, disabled: !field.disabled })}
      />
    </PanelShell>
  );
}

// Input Date: title + subtitle + required + a Time (date+time vs date-only)
// toggle — no min/max date, matches the reference tool's own panel.
function DatePanel({
  field,
  onChange,
  onClose,
}: {
  field: SurveyField;
  onChange: (field: SurveyField) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const config = SURVEY_FIELD_CONFIG[field.type];
  const props = field.props ?? createDefaultProps(field.type);

  return (
    <PanelShell title={t(config.labelKey)} onClose={onClose}>
      <FieldLabel>{t('surveyBuilder.properties.enterTitle')}</FieldLabel>
      <Input
        value={field.label}
        onChange={(e) => onChange({ ...field, label: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterTitle')}
      />

      <FieldLabel>{t('surveyBuilder.properties.enterSubtitle')}</FieldLabel>
      <Input
        value={field.subtitle ?? ''}
        onChange={(e) => onChange({ ...field, subtitle: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterSubtitle')}
      />

      <RequiredField required={!!field.required} onChange={(required) => onChange({ ...field, required })} />

      <FieldLabel>{t('surveyBuilder.properties.time')}</FieldLabel>
      <Segmented<'no' | 'yes'>
        value={props.time ? 'yes' : 'no'}
        onChange={(v) => onChange({ ...field, props: { ...props, time: v === 'yes' } })}
        options={[
          { value: 'no', label: t('surveyBuilder.properties.no') },
          { value: 'yes', label: t('surveyBuilder.properties.yes') },
        ]}
      />

      <PanelActions
        disabled={!!field.disabled}
        onClear={() => onChange({ ...field, label: '', subtitle: '', props: createDefaultProps(field.type) })}
        onToggleDisabled={() => onChange({ ...field, disabled: !field.disabled })}
      />
    </PanelShell>
  );
}

// Single/Multiple Choice: title + a bulk "list of questions" textarea (one
// option per line) + required — matches the reference tool's own panel.
// The individual per-option add/remove UI lives directly in the canvas.
function ChoicePanel({
  field,
  onChange,
  onClose,
}: {
  field: SurveyField;
  onChange: (field: SurveyField) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const config = SURVEY_FIELD_CONFIG[field.type];
  const props = field.props ?? createDefaultProps(field.type);
  const options = Array.isArray(props.options) ? (props.options as string[]) : [];

  return (
    <PanelShell title={t(config.labelKey)} onClose={onClose}>
      <FieldLabel>{t('surveyBuilder.properties.enterTitle')}</FieldLabel>
      <Input
        value={field.label}
        onChange={(e) => onChange({ ...field, label: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterTitle')}
      />

      <FieldLabel>{t('surveyBuilder.properties.listOfQuestions')}</FieldLabel>
      <textarea
        value={options.join('\n')}
        onChange={(e) => onChange({ ...field, props: { ...props, options: e.target.value.split('\n') } })}
        rows={6}
        className="w-full rounded-md border px-3 py-1.5 text-sm"
      />

      <RequiredField required={!!field.required} onChange={(required) => onChange({ ...field, required })} />

      <PanelActions
        disabled={!!field.disabled}
        onClear={() => onChange({ ...field, label: '', props: createDefaultProps(field.type) })}
        onToggleDisabled={() => onChange({ ...field, disabled: !field.disabled })}
      />
    </PanelShell>
  );
}

// Divider / Page Break: no content to configure, but the reference tool
// still shows a (no-op) Clear button alongside Disable.
function StructuralPanel({
  field,
  onChange,
  onClose,
}: {
  field: SurveyField;
  onChange: (f: SurveyField) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const config = SURVEY_FIELD_CONFIG[field.type];
  return (
    <PanelShell title={t(config.labelKey)} onClose={onClose}>
      <PanelActions
        disabled={!!field.disabled}
        onClear={() => {}}
        onToggleDisabled={() => onChange({ ...field, disabled: !field.disabled })}
      />
    </PanelShell>
  );
}

// Image / Video: no title at all — just the upload, a width value, and alignment.
function MediaPanel({
  field,
  onChange,
  onClose,
}: {
  field: SurveyField;
  onChange: (field: SurveyField) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const config = SURVEY_FIELD_CONFIG[field.type];
  const props = field.props ?? createDefaultProps(field.type);
  const width = num(props, 'width', 100);
  const align = (props.align as TextAlign) ?? 'center';

  const kind: MediaKind = field.type === 'image' ? 'image' : 'video';
  const src = mediaSrc(props);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  // The upload finishes after the user may have edited other props; read the latest.
  const latest = useRef({ field, props });
  useEffect(() => {
    latest.current = { field, props };
  });

  function updateProps(patch: FieldProps) {
    onChange({ ...field, props: { ...props, ...patch } });
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_MEDIA_BYTES[kind]) {
      toast.add({
        title: t('surveyBuilder.properties.mediaTooLarge', { size: MAX_MEDIA_BYTES[kind] / 1024 / 1024 }),
        type: 'error',
      });
      return;
    }
    setUploading(true);
    try {
      const { url } = await uploadMedia(kind, file);
      const { field: current, props: currentProps } = latest.current;
      onChange({ ...current, props: { ...currentProps, src: url } });
    } catch (error) {
      toast.add({
        title: error instanceof Error ? error.message : t('surveyBuilder.properties.mediaUploadFailed'),
        type: 'error',
      });
    } finally {
      setUploading(false);
    }
  }

  return (
    <PanelShell title={t(config.labelKey)} onClose={onClose}>
      <FieldLabel>{t(kind === 'image' ? 'surveyBuilder.properties.uploadImage' : 'surveyBuilder.properties.uploadVideo')}</FieldLabel>
      {src && (
        <div className="relative mb-2 overflow-hidden rounded-lg border">
          {kind === 'image' ? (
            <img src={src} alt="" className="h-auto w-full" />
          ) : (
            <video src={src} controls preload="metadata" playsInline className="w-full bg-black" />
          )}
          <button
            type="button"
            onClick={() => updateProps({ src: undefined })}
            aria-label={t('surveyBuilder.properties.mediaRemove')}
            className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white hover:bg-black/75"
          >
            <X className="size-3.5" />
            {t('surveyBuilder.properties.mediaRemove')}
          </button>
        </div>
      )}
      <button
        type="button"
        disabled={uploading}
        onClick={() => fileRef.current?.click()}
        className="flex h-16 w-full flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed text-sm text-muted-foreground hover:bg-muted disabled:opacity-60"
      >
        {uploading ? (
          <span className="flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" />
            {t('surveyBuilder.properties.mediaUploading')}
          </span>
        ) : (
          <>
            <span>{t(src ? 'surveyBuilder.properties.mediaReplace' : 'surveyBuilder.properties.uploadButton')}</span>
            <span className="text-xs">
              {t(kind === 'image' ? 'surveyBuilder.properties.mediaImageHint' : 'surveyBuilder.properties.mediaVideoHint', {
                size: MAX_MEDIA_BYTES[kind] / 1024 / 1024,
              })}
            </span>
          </>
        )}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept={MEDIA_ACCEPT[kind]}
        className="hidden"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <FieldLabel>{t('surveyBuilder.properties.width')}</FieldLabel>
      <Input type="number" min={1} max={100} value={width} onChange={(e) => updateProps({ width: Number(e.target.value) || width })} />

      <FieldLabel>{t('surveyBuilder.properties.alignText')}</FieldLabel>
      <Segmented<TextAlign>
        value={align}
        onChange={(next) => updateProps({ align: next })}
        options={[
          { value: 'left', label: t('surveyBuilder.properties.left') },
          { value: 'center', label: t('surveyBuilder.properties.center') },
          { value: 'right', label: t('surveyBuilder.properties.right') },
        ]}
      />

      <PanelActions
        disabled={!!field.disabled}
        onClear={() => onChange({ ...field, props: createDefaultProps(field.type) })}
        onToggleDisabled={() => onChange({ ...field, disabled: !field.disabled })}
      />
    </PanelShell>
  );
}

// Input Table / Evaluate Important: title + a bulk "questions" list (rows)
// + a bulk "answers" list (columns) + a select-multiple toggle + required.
function GridPanel({
  field,
  onChange,
  onClose,
}: {
  field: SurveyField;
  onChange: (field: SurveyField) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const config = SURVEY_FIELD_CONFIG[field.type];
  const props = field.props ?? createDefaultProps(field.type);
  const questions = list(props, 'questions');
  const answers = list(props, 'answers');

  function updateProps(patch: FieldProps) {
    onChange({ ...field, props: { ...props, ...patch } });
  }

  return (
    <PanelShell title={t(config.labelKey)} onClose={onClose}>
      <FieldLabel>{t('surveyBuilder.properties.enterTitle')}</FieldLabel>
      <Input
        value={field.label}
        onChange={(e) => onChange({ ...field, label: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterTitle')}
      />

      <FieldLabel>{t('surveyBuilder.properties.listOfQuestions')}</FieldLabel>
      <textarea
        value={questions.join('\n')}
        onChange={(e) => updateProps({ questions: e.target.value.split('\n') })}
        rows={4}
        className="w-full rounded-md border px-3 py-1.5 text-sm"
      />

      <FieldLabel>{t('surveyBuilder.properties.answers')}</FieldLabel>
      <textarea
        value={answers.join('\n')}
        onChange={(e) => updateProps({ answers: e.target.value.split('\n') })}
        rows={4}
        className="w-full rounded-md border px-3 py-1.5 text-sm"
      />

      <FieldLabel>{t('surveyBuilder.properties.selectMultiple')}</FieldLabel>
      <Segmented<'no' | 'yes'>
        value={props.multiple ? 'yes' : 'no'}
        onChange={(v) => updateProps({ multiple: v === 'yes' })}
        options={[
          { value: 'no', label: t('surveyBuilder.properties.no') },
          { value: 'yes', label: t('surveyBuilder.properties.yes') },
        ]}
      />

      <RequiredField required={!!field.required} onChange={(required) => onChange({ ...field, required })} />

      <PanelActions
        disabled={!!field.disabled}
        onClear={() => onChange({ ...field, label: '', props: createDefaultProps(field.type) })}
        onToggleDisabled={() => onChange({ ...field, disabled: !field.disabled })}
      />
    </PanelShell>
  );
}

// Star Rating / Scale Rating: title + required only — no configurable
// scale, matches the reference tool's own (minimal) panel.
function RatingPanel({
  field,
  onChange,
  onClose,
}: {
  field: SurveyField;
  onChange: (field: SurveyField) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const config = SURVEY_FIELD_CONFIG[field.type];

  return (
    <PanelShell title={t(config.labelKey)} onClose={onClose}>
      <FieldLabel>{t('surveyBuilder.properties.enterTitle')}</FieldLabel>
      <Input
        value={field.label}
        onChange={(e) => onChange({ ...field, label: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterTitle')}
      />

      <FieldLabel>{t('surveyBuilder.properties.enterSubtitle')}</FieldLabel>
      <Input
        value={field.subtitle ?? ''}
        onChange={(e) => onChange({ ...field, subtitle: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterSubtitle')}
      />

      <RequiredField required={!!field.required} onChange={(required) => onChange({ ...field, required })} />

      <PanelActions
        disabled={!!field.disabled}
        onClear={() => onChange({ ...field, label: '', subtitle: '' })}
        onToggleDisabled={() => onChange({ ...field, disabled: !field.disabled })}
      />
    </PanelShell>
  );
}

// Signature: title + required + a title text color.
function SignaturePanel({
  field,
  onChange,
  onClose,
}: {
  field: SurveyField;
  onChange: (field: SurveyField) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const config = SURVEY_FIELD_CONFIG[field.type];
  const props = field.props ?? createDefaultProps(field.type);
  const titleColor = str(props, 'titleColor', '#000000');

  return (
    <PanelShell title={t(config.labelKey)} onClose={onClose}>
      <FieldLabel>{t('surveyBuilder.properties.enterTitle')}</FieldLabel>
      <Input
        value={field.label}
        onChange={(e) => onChange({ ...field, label: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterTitle')}
      />

      <RequiredField required={!!field.required} onChange={(required) => onChange({ ...field, required })} />

      <FieldLabel>{t('surveyBuilder.properties.titleColor')}</FieldLabel>
      <ColorField value={titleColor} onChange={(next) => onChange({ ...field, props: { ...props, titleColor: next } })} />

      <PanelActions
        disabled={!!field.disabled}
        onClear={() => onChange({ ...field, label: '', props: createDefaultProps(field.type) })}
        onToggleDisabled={() => onChange({ ...field, disabled: !field.disabled })}
      />
    </PanelShell>
  );
}

// Upload: title + required only.
function UploadPanel({
  field,
  onChange,
  onClose,
}: {
  field: SurveyField;
  onChange: (field: SurveyField) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const config = SURVEY_FIELD_CONFIG[field.type];

  return (
    <PanelShell title={t(config.labelKey)} onClose={onClose}>
      <FieldLabel>{t('surveyBuilder.properties.enterTitle')}</FieldLabel>
      <Input
        value={field.label}
        onChange={(e) => onChange({ ...field, label: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterTitle')}
      />

      <RequiredField required={!!field.required} onChange={(required) => onChange({ ...field, required })} />

      <PanelActions
        disabled={!!field.disabled}
        onClear={() => onChange({ ...field, label: '' })}
        onToggleDisabled={() => onChange({ ...field, disabled: !field.disabled })}
      />
    </PanelShell>
  );
}

// Options: title + subtitle + required — the nested option tree itself is
// edited directly in the canvas, matching the reference tool's own panel.
function OptionsPanel({
  field,
  onChange,
  onClose,
}: {
  field: SurveyField;
  onChange: (field: SurveyField) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const config = SURVEY_FIELD_CONFIG[field.type];

  return (
    <PanelShell title={t(config.labelKey)} onClose={onClose}>
      <FieldLabel>{t('surveyBuilder.properties.enterTitle')}</FieldLabel>
      <Input
        value={field.label}
        onChange={(e) => onChange({ ...field, label: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterTitle')}
      />

      <FieldLabel>{t('surveyBuilder.properties.enterSubtitle')}</FieldLabel>
      <Input
        value={field.subtitle ?? ''}
        onChange={(e) => onChange({ ...field, subtitle: e.target.value })}
        placeholder={t('surveyBuilder.properties.enterSubtitle')}
      />

      <RequiredField required={!!field.required} onChange={(required) => onChange({ ...field, required })} />

      <PanelActions
        disabled={!!field.disabled}
        onClear={() => onChange({ ...field, label: '', subtitle: '', props: createDefaultProps(field.type) })}
        onToggleDisabled={() => onChange({ ...field, disabled: !field.disabled })}
      />
    </PanelShell>
  );
}

function num(props: FieldProps, key: string, fallback: number): number {
  const v = props[key];
  return typeof v === 'number' ? v : fallback;
}

function str(props: FieldProps, key: string, fallback = ''): string {
  const v = props[key];
  return typeof v === 'string' ? v : fallback;
}

function list(props: FieldProps, key: string): string[] {
  const v = props[key];
  return Array.isArray(v) ? (v as string[]) : [];
}

export function PropertiesPanel({ field, onChange, onClose }: PropertiesPanelProps) {
  if (field.type === 'heading') {
    const heading = field.heading ?? createDefaultHeadingProps();
    return <HeadingPanel field={field} heading={heading} onChange={onChange} onClose={onClose} />;
  }
  if (field.type === 'paragraph') {
    const paragraph = field.paragraph ?? createDefaultParagraphProps();
    return <ParagraphPanel field={field} paragraph={paragraph} onChange={onChange} onClose={onClose} />;
  }
  if (field.type === 'shortText' || field.type === 'longText') {
    return <TextQuestionPanel field={field} onChange={onChange} onClose={onClose} />;
  }
  if (field.type === 'inputDate') {
    return <DatePanel field={field} onChange={onChange} onClose={onClose} />;
  }
  if (field.type === 'singleChoice' || field.type === 'multipleChoice' || field.type === 'dropdown') {
    return <ChoicePanel field={field} onChange={onChange} onClose={onClose} />;
  }
  if (field.type === 'image' || field.type === 'video') {
    return <MediaPanel field={field} onChange={onChange} onClose={onClose} />;
  }
  if (field.type === 'inputTable' || field.type === 'evaluateImportant') {
    return <GridPanel field={field} onChange={onChange} onClose={onClose} />;
  }
  if (field.type === 'starRating' || field.type === 'scaleRating') {
    return <RatingPanel field={field} onChange={onChange} onClose={onClose} />;
  }
  if (field.type === 'signature') {
    return <SignaturePanel field={field} onChange={onChange} onClose={onClose} />;
  }
  if (field.type === 'upload') {
    return <UploadPanel field={field} onChange={onChange} onClose={onClose} />;
  }
  if (field.type === 'options') {
    return <OptionsPanel field={field} onChange={onChange} onClose={onClose} />;
  }
  return <StructuralPanel field={field} onChange={onChange} onClose={onClose} />;
}
