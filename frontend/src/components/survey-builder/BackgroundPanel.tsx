import { UserPlus, Upload } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { SlidingToggle } from '@/components/ui/sliding-toggle';
import { cn } from '@/lib/utils';

// Decorative placeholders for the photo library grid — no real assets/upload
// wired up yet, this whole panel is visual-only until the Publish phase.
const PLACEHOLDER_SWATCHES = [
  'from-slate-700 to-slate-900',
  'from-amber-200 to-orange-300',
  'from-emerald-700 to-teal-900',
  'from-sky-200 to-blue-300',
  'from-rose-200 to-pink-300',
  'from-stone-400 to-stone-600',
];

function TransparentSwatch() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0 overflow-hidden rounded-full ring-1 ring-inset ring-black/10">
      <defs>
        <pattern id="transparent-checker" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="#fff" />
          <rect width="2" height="2" fill="#d4d4d8" />
          <rect x="2" y="2" width="2" height="2" fill="#d4d4d8" />
        </pattern>
      </defs>
      <circle cx="8" cy="8" r="8" fill="url(#transparent-checker)" />
      <line x1="2.5" y1="13.5" x2="13.5" y2="2.5" stroke="#ef4444" strokeWidth="1.3" />
    </svg>
  );
}

function LayoutPreviewClassic() {
  return (
    <svg viewBox="0 0 120 90" className="h-full w-full">
      <rect x="10" y="10" width="16" height="16" rx="3" fill="white" fillOpacity={0.5} />
      <rect x="32" y="12" width="70" height="6" rx="3" fill="white" fillOpacity={0.7} />
      <rect x="10" y="34" width="16" height="16" rx="3" fill="white" fillOpacity={0.5} />
      <rect x="32" y="36" width="60" height="6" rx="3" fill="white" fillOpacity={0.7} />
      <rect x="10" y="58" width="16" height="16" rx="3" fill="white" fillOpacity={0.5} />
      <rect x="32" y="60" width="50" height="6" rx="3" fill="white" fillOpacity={0.7} />
      <rect x="70" y="76" width="32" height="8" rx="4" fill="white" />
    </svg>
  );
}

function LayoutPreviewCard() {
  return (
    <svg viewBox="0 0 120 90" className="h-full w-full">
      <rect x="10" y="14" width="16" height="10" rx="3" fill="currentColor" className="text-muted-foreground/30" />
      <rect x="32" y="16" width="70" height="6" rx="3" fill="currentColor" className="text-muted-foreground/30" />
      <rect x="10" y="34" width="92" height="16" rx="4" fill="#34d399" fillOpacity={0.85} />
      <circle cx="20" cy="70" r="4" fill="#3b82f6" />
      <line x1="24" y1="70" x2="55" y2="70" stroke="#3b82f6" strokeWidth={2} />
      <circle cx="60" cy="70" r="4" fill="#3b82f6" />
      <line x1="64" y1="70" x2="95" y2="70" stroke="#93c5fd" strokeWidth={2} />
      <circle cx="100" cy="70" r="4" fill="#93c5fd" />
    </svg>
  );
}

export function BackgroundPanel() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'image' | 'layout' | 'collaborate'>('image');
  const [layout, setLayout] = useState<'classic' | 'card'>('classic');

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <SlidingToggle
        value={tab}
        onChange={setTab}
        className="mb-4"
        thumbClassName="bg-background shadow-sm"
        activeClassName="text-foreground"
        options={[
          { value: 'image', label: t('surveyBuilder.background.imageTab') },
          { value: 'layout', label: t('surveyBuilder.background.layoutTab') },
          { value: 'collaborate', label: t('surveyBuilder.background.collaborateTab') },
        ]}
      />

      {tab === 'image' && (
        <>
          <button
            type="button"
            className="mb-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors hover:border-muted-foreground/30 hover:bg-muted"
          >
            <TransparentSwatch />
            {t('surveyBuilder.background.transparent')}
          </button>

          {/* Not wired up yet — real upload lands in the Publish phase. */}
          <button
            type="button"
            className="mb-4 flex h-28 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-muted-foreground/30 bg-muted/20 text-sm font-medium text-muted-foreground transition-colors hover:border-blue-400 hover:bg-blue-50/50 hover:text-blue-600"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-background shadow-sm ring-1 ring-black/5">
              <Upload className="size-4" />
            </span>
            {t('surveyBuilder.background.upload')}
          </button>

          <div className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {t('surveyBuilder.background.photoLibrary')}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {PLACEHOLDER_SWATCHES.map((gradient, i) => (
              <button key={i} type="button" className={cn('aspect-video rounded-lg bg-linear-to-br', gradient)} />
            ))}
          </div>
        </>
      )}

      {tab === 'layout' && (
        <div className="flex flex-col gap-4">
          {(
            [
              {
                key: 'classic' as const,
                titleKey: 'surveyBuilder.background.classicForm',
                descKey: 'surveyBuilder.background.classicFormDesc',
                Preview: LayoutPreviewClassic,
                previewClass: 'bg-blue-400 text-white',
              },
              {
                key: 'card' as const,
                titleKey: 'surveyBuilder.background.cardForm',
                descKey: 'surveyBuilder.background.cardFormDesc',
                Preview: LayoutPreviewCard,
                previewClass: 'bg-background',
              },
            ]
          ).map(({ key, titleKey, descKey, Preview, previewClass }) => (
            <button
              key={key}
              type="button"
              onClick={() => setLayout(key)}
              className={cn(
                'flex flex-col gap-2 rounded-lg border p-3 text-left transition-colors',
                layout === key ? 'border-blue-500 ring-2 ring-blue-500/20' : 'hover:border-muted-foreground/30',
              )}
            >
              <span className="text-sm font-bold">{t(titleKey)}</span>
              <span className={cn('flex h-24 items-center justify-center rounded-md p-3', previewClass)}>
                <Preview />
              </span>
              <span className="text-xs text-muted-foreground">{t(descKey)}</span>
            </button>
          ))}
        </div>
      )}

      {tab === 'collaborate' && (
        <div className="flex items-center gap-2">
          <Input placeholder={t('surveyBuilder.background.userIdPlaceholder')} className="flex-1" />
          <button
            type="button"
            aria-label={t('surveyBuilder.background.invite')}
            className="flex size-9 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white hover:bg-blue-700"
          >
            <UserPlus className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
