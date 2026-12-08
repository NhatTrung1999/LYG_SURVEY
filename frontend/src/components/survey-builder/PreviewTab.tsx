import { Layers, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DynamicFieldsPreview } from '@/components/common/DynamicFieldsPreview';
import { Button } from '@/components/ui/button';
import { SURVEYOR_INFO_FIELDS } from '@/config/surveyorInfo';
import { backgroundStyle } from '@/lib/surveyBackground';
import { cn } from '@/lib/utils';
import type { PublishSettings, SurveyField } from '@/types/survey';

function pairRows<T>(items: T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2));
  }
  return rows;
}

interface PreviewTabProps {
  title: string;
  fields: SurveyField[];
  settings: PublishSettings;
  /** The builder has changes that are not in the database yet. */
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
}

// Shows the survey exactly as it is in the builder right now. When there are
// unsaved changes a banner says so, since what respondents get is the saved
// version in the database.
export function PreviewTab({ title, fields, settings, dirty, saving, onSave }: PreviewTabProps) {
  const { t } = useTranslation();
  // Surveyor-info block only applies to LY GROUP respondents, and only the
  // inputs ticked in the Publish tab.
  const surveyorInfo =
    settings.whoFillOut === 'lyGroup'
      ? SURVEYOR_INFO_FIELDS.filter((f) => settings.surveyorInfoFields.includes(f.key)).map((f) => [
          ...f.labels,
        ])
      : [];
  const rows = pairRows(surveyorInfo);
  const background = backgroundStyle(settings.backgroundImageUrl);
  const card = settings.transparent ? 'bg-background/70 backdrop-blur-sm' : 'bg-background';

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-4 wrap-anywhere">
        {dirty && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
            <TriangleAlert className="size-4 shrink-0" />
            <p className="flex-1 text-sm">{t('surveyBuilder.previewUnsaved')}</p>
            <Button size="sm" onClick={onSave} disabled={saving}>
              {saving ? t('surveyBuilder.saving') : t('surveyBuilder.save')}
            </Button>
          </div>
        )}

        {settings.layout === 'card' && (
          <p className="flex items-center gap-2 rounded-xl border bg-muted/40 px-4 py-2.5 text-sm text-muted-foreground">
            <Layers className="size-4 shrink-0" />
            {t('surveyBuilder.previewCardNote')}
          </p>
        )}

        {/* The form as respondents see it: background behind, cards on top
            (see-through when "transparent" is on). */}
        <div
          className={cn('flex flex-col gap-4 rounded-2xl', background && 'p-4 sm:p-6')}
          style={background}
        >
        <h2 className={cn('text-xl font-bold tracking-tight', background && cn(card, 'rounded-lg border px-4 py-3'))}>
          {title || t('surveyBuilder.newForm')}
        </h2>

        {rows.length > 0 && (
        <div className={cn('overflow-hidden rounded-lg border', background && card)}>
          {rows.map((row, index) => (
            <div
              key={row.map((lines) => lines[0]).join('-')}
              className={cn('grid grid-cols-2 divide-x', index > 0 && 'border-t')}
            >
              {row.map((lines) => (
                <div key={lines[0]} className="px-4 py-3">
                  <div className="grid grid-cols-[minmax(80px,45%)_1fr] items-center gap-3">
                    <div className="flex flex-col gap-0.5 text-sm text-foreground">
                      {lines.map((line) => (
                        <span key={line}>{line}</span>
                      ))}
                    </div>
                    <input disabled className="h-9 w-full rounded-md border bg-muted/40 px-3 text-sm" />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
        )}

        <div className={cn('rounded-lg', background && card)}>
          <DynamicFieldsPreview fields={fields} />
        </div>
        </div>
      </div>
    </div>
  );
}
