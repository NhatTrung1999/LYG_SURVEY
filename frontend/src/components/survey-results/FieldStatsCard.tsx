import { useTranslation } from 'react-i18next';
import type { FieldStats } from '@/services/survey-results.service';
import { BarList, ColumnChart, GridHeatmap } from './Charts';

const nf = new Intl.NumberFormat('en-US');

function Body({ stats }: { stats: FieldStats }) {
  const { t, i18n } = useTranslation();
  const tooltip = (label: string, count: number, percent: number) =>
    t('results.barTooltip', { label: label || '—', count: nf.format(count), percent });

  switch (stats.kind) {
    case 'choice':
      return (
        <>
          <BarList items={stats.options} total={stats.answered} formatTooltip={tooltip} />
          {stats.multiple && <p className="mt-3 text-xs text-muted-foreground">{t('results.multipleHint')}</p>}
        </>
      );

    case 'rating':
      return (
        <div className="flex flex-wrap items-end gap-6">
          <div>
            <p className="text-3xl font-semibold">{stats.average === null ? '—' : stats.average.toFixed(1)}</p>
            <p className="text-xs text-muted-foreground">{t('results.averageOf5')}</p>
          </div>
          <div className="min-w-56 flex-1">
            <ColumnChart
              height={110}
              data={stats.distribution.map((d) => ({
                key: d.label,
                label: stats.type === 'starRating' ? `${d.label}★` : d.label,
                value: d.count,
                tooltip: t('results.ratingTooltip', { value: d.label, count: nf.format(d.count) }),
              }))}
            />
          </div>
        </div>
      );

    case 'grid':
      return <GridHeatmap rows={stats.rows} columns={stats.columns} counts={stats.counts} />;

    case 'options':
      return (
        <div className="flex flex-col gap-4">
          <BarList items={stats.options} total={stats.answered} formatTooltip={tooltip} />
          {stats.options
            .filter((o) => o.children.some((c) => c.count > 0))
            .map((o) => (
              <div key={o.label} className="ml-4 border-l pl-4">
                <p className="mb-2 text-xs font-medium text-muted-foreground">{o.label}</p>
                <BarList items={o.children} total={o.count} formatTooltip={tooltip} />
              </div>
            ))}
        </div>
      );

    case 'text':
      return stats.samples.length === 0 ? null : (
        <div className="flex flex-col divide-y rounded-lg border">
          {stats.samples.map((s, i) => (
            <div key={i} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
              <p className="min-w-0 flex-1 whitespace-pre-line wrap-break-word">{s.value}</p>
              <span className="shrink-0 text-xs text-muted-foreground">
                {new Date(s.submittedAt).toLocaleString(i18n.language, { dateStyle: 'short', timeStyle: 'short' })}
              </span>
            </div>
          ))}
          {stats.answered > stats.samples.length && (
            <p className="px-3 py-2 text-xs text-muted-foreground">
              {t('results.moreInResponses', { count: stats.answered - stats.samples.length })}
            </p>
          )}
        </div>
      );

    case 'files':
      return <p className="text-sm">{t('results.filesUploaded', { count: stats.fileCount })}</p>;

    default:
      // signature etc.: the "answered" count in the header says it all.
      return null;
  }
}

/** One question's statistics on the Summary tab. */
export function FieldStatsCard({ stats, number, total }: { stats: FieldStats; number: number; total: number }) {
  const { t } = useTranslation();
  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-background p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          <span className="mr-1 text-muted-foreground">{number}.</span>
          {stats.label}
        </h3>
        <p className="text-xs text-muted-foreground">
          {t('results.answeredOf', { answered: nf.format(stats.answered), total: nf.format(total) })}
        </p>
      </header>
      {stats.answered === 0 ? (
        <p className="text-sm text-muted-foreground">{t('results.noAnswers')}</p>
      ) : (
        <Body stats={stats} />
      )}
    </section>
  );
}
