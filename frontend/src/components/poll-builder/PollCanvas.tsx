import { Play, Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { PollQuestion } from '@/types/poll';

interface PollCanvasProps {
  question: PollQuestion | null;
  onUpdate: (patch: Partial<PollQuestion>) => void;
}

export function PollCanvas({ question, onUpdate }: PollCanvasProps) {
  const { t } = useTranslation();

  function setOption(index: number, value: string) {
    if (!question) return;
    const next = [...question.options];
    next[index] = value;
    onUpdate({ options: next });
  }

  function removeOption(index: number) {
    if (!question) return;
    onUpdate({ options: question.options.filter((_, i) => i !== index) });
  }

  return (
    <div className="flex flex-1 flex-col gap-4 overflow-y-auto">
      {question ? (
        <div className="rounded-xl border bg-background p-4 shadow-sm">
          <input
            value={question.label}
            onChange={(e) => onUpdate({ label: e.target.value })}
            placeholder={t('pollBuilder.untitled')}
            className="mb-3 w-full border-0 bg-transparent text-base font-semibold outline-none placeholder:text-muted-foreground/60"
          />
          <div className="flex flex-col gap-3">
            {question.options.map((option, i) => (
              <div key={i} className="flex items-center gap-3">
                <span
                  className={cn(
                    'size-4 shrink-0 border border-muted-foreground',
                    question.type === 'singleChoice' ? 'rounded-full' : 'rounded-sm',
                  )}
                />
                <div className="flex-1">
                  <input
                    value={option}
                    onChange={(e) => setOption(i, e.target.value)}
                    placeholder={`${t('surveyBuilder.optionPlaceholder')} ${i + 1}`}
                    className="mb-1 w-full border-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground/60"
                  />
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full w-0 rounded-full bg-blue-500" />
                  </div>
                </div>
                <span className="w-9 shrink-0 text-right text-xs text-muted-foreground">0%</span>
                <span className="w-5 shrink-0 text-right text-xs text-muted-foreground">0</span>
                <button
                  type="button"
                  aria-label={t('surveyBuilder.properties.removeOption')}
                  onClick={() => removeOption(i)}
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onUpdate({ options: [...question.options, ''] })}
            className="mt-3 flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            <Plus className="size-3.5" />
            {t('surveyBuilder.properties.addOption')}
          </button>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          {t('pollBuilder.emptyState')}
        </div>
      )}

      <div className="flex items-center justify-between rounded-xl border bg-background p-4 shadow-sm">
        <button
          type="button"
          className="flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Play className="size-4" fill="currentColor" />
          {t('pollBuilder.startPoll')}
        </button>
        <div className="flex items-center gap-6 text-center">
          <div>
            <p className="text-lg font-bold text-blue-600">0</p>
            <p className="text-xs text-muted-foreground">{t('pollBuilder.people')}</p>
          </div>
          <div>
            <p className="text-lg font-bold text-emerald-600">0</p>
            <p className="text-xs text-muted-foreground">{t('pollBuilder.questionsAnswered')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
