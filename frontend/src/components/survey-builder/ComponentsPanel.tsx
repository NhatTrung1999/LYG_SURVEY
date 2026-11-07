import { useDraggable } from '@dnd-kit/core';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { SURVEY_FIELD_GROUPS, type SurveyFieldConfig } from '@/config/surveyFields';
import { cn } from '@/lib/utils';
import type { SurveyFieldType } from '@/types/survey';

interface ComponentsPanelProps {
  onAdd: (type: SurveyFieldType) => void;
  // Preview / Publish tabs: the palette stays visible but can't add or drag fields.
  disabled?: boolean;
}

function PaletteItem({
  type,
  icon: Icon,
  labelKey,
  onAdd,
  disabled,
}: SurveyFieldConfig & {
  onAdd: (type: SurveyFieldType) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${type}`,
    data: { source: 'palette', type },
    disabled,
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={() => onAdd(type)}
      disabled={disabled}
      className={cn(
        'flex touch-none items-center gap-3 border-b px-4 py-2.5 text-left text-sm font-medium transition-colors hover:bg-muted',
        'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
        isDragging && 'opacity-40',
      )}
      {...listeners}
      {...attributes}
    >
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      {t(labelKey)}
    </button>
  );
}

export function ComponentsPanel({ onAdd, disabled }: ComponentsPanelProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="flex h-full w-64 shrink-0 flex-col overflow-y-auto border-r bg-background">
      <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-bold tracking-tight">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label={t('surveyBuilder.back')}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
        </button>
        {t('surveyBuilder.componentsTitle')}
      </div>
      {SURVEY_FIELD_GROUPS.map((group) => (
        <div key={group.key}>
          <div className="bg-muted px-4 py-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {t(group.labelKey)}
          </div>
          <div className="flex flex-col">
            {group.fields.map((field) => (
              <PaletteItem key={field.type} {...field} onAdd={onAdd} disabled={disabled} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
