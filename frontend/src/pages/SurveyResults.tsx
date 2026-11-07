import { ArrowLeft, Copy, FileSpreadsheet, Pencil, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { ColumnChart, StatTile, type ColumnDatum } from '@/components/survey-results/Charts';
import { FieldStatsCard } from '@/components/survey-results/FieldStatsCard';
import { ResponsesTab } from '@/components/survey-results/ResponsesTab';
import { Button } from '@/components/ui/button';
import { SlidingToggle } from '@/components/ui/sliding-toggle';
import { toast } from '@/components/ui/toast';
import { formatDuration } from '@/lib/surveyAnswers';
import { copyText } from '@/lib/utils';
import { surveyShareUrl } from '@/services/public-survey.service';
import { exportResponsesExcel, getSurveyStats, type SurveyStats } from '@/services/survey-results.service';
import { useSurveysStore, type SurveyStatus } from '@/stores/surveys.store';

type ResultsTab = 'summary' | 'responses';

const STATUS_BADGE: Record<SurveyStatus, string> = {
  open: 'bg-emerald-50 text-emerald-700',
  draft: 'bg-amber-50 text-amber-700',
  closed: 'bg-red-50 text-red-700',
  archived: 'bg-slate-100 text-slate-600',
};

/** Every calendar day from the first to the last response, zero-filled, so gaps show. */
function fillDays(timeline: SurveyStats['timeline']) {
  if (timeline.length === 0) return [];
  const counts = new Map(timeline.map((t) => [t.day, t.total]));
  const days: { day: string; total: number }[] = [];
  const cursor = new Date(`${timeline[0].day}T00:00:00Z`);
  const end = new Date(`${timeline[timeline.length - 1].day}T00:00:00Z`);
  while (cursor <= end && days.length < 366) {
    const key = cursor.toISOString().slice(0, 10);
    days.push({ day: key, total: counts.get(key) ?? 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

export default function SurveyResults() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const survey = useSurveysStore((state) => state.surveys.find((s) => s.id === id));
  const listLoading = useSurveysStore((state) => state.loading);

  const [tab, setTab] = useState<ResultsTab>('summary');
  const [stats, setStats] = useState<SurveyStats | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getSurveyStats(id)
      .then((result) => {
        if (cancelled) return;
        setStats(result);
        setStatsError(null);
        // Keep the list page's response count in step (e.g. after deletions).
        useSurveysStore
          .getState()
          .setSurveys((prev) => prev.map((s) => (s.id === id ? { ...s, responses: result.summary.total } : s)));
      })
      .catch((error: unknown) => {
        if (!cancelled) setStatsError(error instanceof Error ? error.message : t('results.loadFailed'));
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey, t]);

  const refresh = () => setReloadKey((k) => k + 1);

  async function handleExport() {
    setExporting(true);
    try {
      await exportResponsesExcel(id, survey?.title ?? 'survey');
    } catch (error) {
      toast.add({ title: error instanceof Error ? error.message : t('results.downloadFailed'), type: 'error' });
    } finally {
      setExporting(false);
    }
  }

  async function handleCopyLink() {
    try {
      await copyText(surveyShareUrl(id));
      toast.add({ title: t('surveyBuilder.publish.linkCopied'), type: 'success' });
    } catch {
      toast.add({ title: t('surveyBuilder.publish.copyFailed'), type: 'error' });
    }
  }

  if (!survey) {
    return (
      <div className="p-6">
        {listLoading ? (
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        ) : (
          <p className="text-sm text-muted-foreground">{t('fill.error.notFound')}</p>
        )}
      </div>
    );
  }

  const nf = new Intl.NumberFormat(`${i18n.language}-u-nu-latn`);
  const dayFmt = new Intl.DateTimeFormat(i18n.language, { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
  const days = stats ? fillDays(stats.timeline) : [];
  // Label at most ~8 days under the axis; every day keeps its tooltip.
  const labelEvery = Math.max(1, Math.ceil(days.length / 8));
  const timelineData: ColumnDatum[] = days.map((d, i) => {
    const date = dayFmt.format(new Date(`${d.day}T00:00:00Z`));
    return {
      key: d.day,
      label: i % labelEvery === 0 || i === days.length - 1 ? date : '',
      value: d.total,
      tooltip: t('results.dayTooltip', { date, count: nf.format(d.total) }),
    };
  });
  const lastAt = stats?.summary.lastAt ? new Date(stats.summary.lastAt) : null;

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/')} aria-label={t('surveyBuilder.back')}>
            <ArrowLeft />
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-lg font-bold tracking-tight">{survey.title}</h2>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[survey.status]}`}>
                {t(`home.status.${survey.status}`)}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">{t('results.title')}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={refresh} aria-label={t('results.refresh')}>
            <RefreshCw />
          </Button>
          <Button variant="outline" size="sm" onClick={handleCopyLink}>
            <Copy />
            {t('surveyBuilder.publish.copyLink')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/surveys/new', { state: { surveyId: id, formName: survey.title } })}
          >
            <Pencil />
            {t('common.edit')}
          </Button>
          <Button size="sm" onClick={handleExport} disabled={exporting}>
            <FileSpreadsheet />
            {exporting ? t('results.exporting') : t('results.export')}
          </Button>
        </div>
      </div>

      <div className="flex shrink-0 justify-center border-b py-3">
        <SlidingToggle
          value={tab}
          onChange={setTab}
          thumbClassName="bg-muted shadow-none"
          activeClassName="text-foreground"
          className="border bg-background"
          options={[
            { value: 'summary', label: t('results.tabs.summary') },
            { value: 'responses', label: t('results.tabs.responses') },
          ]}
        />
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto flex max-w-4xl flex-col gap-5">
          {tab === 'responses' ? (
            <ResponsesTab surveyId={id} fields={survey.fields ?? []} onChanged={refresh} />
          ) : statsError ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{statsError}</p>
          ) : !stats ? (
            <div className="flex flex-col gap-4">
              <div className="grid gap-3 sm:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
                ))}
              </div>
              <div className="h-56 animate-pulse rounded-2xl bg-muted" />
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <StatTile label={t('results.kpi.responses')} value={nf.format(stats.summary.total)} />
                <StatTile
                  label={t('results.kpi.avgTime')}
                  value={formatDuration(
                    stats.summary.avgElapsedSeconds === null ? null : Math.round(stats.summary.avgElapsedSeconds),
                  )}
                />
                <StatTile
                  label={t('results.kpi.lastResponse')}
                  value={lastAt ? lastAt.toLocaleDateString(i18n.language) : '—'}
                  hint={lastAt ? lastAt.toLocaleTimeString(i18n.language, { timeStyle: 'short' }) : undefined}
                />
              </div>

              {stats.summary.total === 0 ? (
                <div className="rounded-2xl border border-dashed px-6 py-12 text-center">
                  <p className="font-medium">{t('results.noResponses')}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{t('results.noResponsesHint')}</p>
                </div>
              ) : (
                <>
                  <section className="rounded-2xl border bg-background p-5">
                    <h3 className="mb-6 font-semibold">{t('results.perDay')}</h3>
                    <ColumnChart data={timelineData} />
                  </section>

                  {stats.fields.map((field, i) => (
                    <FieldStatsCard key={field.fieldId} stats={field} number={i + 1} total={stats.summary.total} />
                  ))}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
