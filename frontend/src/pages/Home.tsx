import { ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ListPage } from '@/components/common/ListPage';
import { toast } from '@/components/ui/toast';
import { copyTitle } from '@/lib/copyTitle';
import { formatRelativeTime } from '@/lib/utils';
import { cloneSurvey, deleteSurvey, updateSurveyStatus } from '@/services/survey.service';
import { toSurveyRow, useSurveysStore, type SurveyStatus } from '@/stores/surveys.store';

const STATUS_STYLES: Record<SurveyStatus, { labelKey: string; dot: string; text: string; bg: string }> = {
  open: { labelKey: 'home.status.open', dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50' },
  draft: { labelKey: 'home.status.draft', dot: 'bg-amber-500', text: 'text-amber-700', bg: 'bg-amber-50' },
  closed: { labelKey: 'home.status.closed', dot: 'bg-red-500', text: 'text-red-700', bg: 'bg-red-50' },
  // Never actually rendered here — archived surveys are filtered out of this
  // list and shown on the Archive page instead. Present only so this map
  // stays exhaustive over SurveyStatus.
  archived: { labelKey: 'home.status.closed', dot: 'bg-red-500', text: 'text-red-700', bg: 'bg-red-50' },
};

type StatusFilter = 'all' | Exclude<SurveyStatus, 'archived'>;

export default function Home() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const allSurveys = useSurveysStore((state) => state.surveys);
  const loading = useSurveysStore((state) => state.loading);
  const setSurveys = useSurveysStore((state) => state.setSurveys);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const activeSurveys = allSurveys.filter((survey) => survey.status !== 'archived');
  const surveys =
    statusFilter === 'all' ? activeSurveys : activeSurveys.filter((survey) => survey.status === statusFilter);
  const formatNumber = (n: number) => new Intl.NumberFormat(`${i18n.language}-u-nu-latn`).format(n);

  // Runs an API call and reports failure as a toast; success toast is optional.
  async function run(action: () => Promise<void>, successKey: string) {
    try {
      await action();
      toast.add({ title: t(successKey), type: 'success' });
    } catch (error) {
      toast.add({ title: error instanceof Error ? error.message : t('home.actionFailed'), type: 'error' });
    }
  }

  return (
    <ListPage
      icon={ClipboardList}
      title={t('home.tabs.all')}
      countLabel={t('home.surveyCount', {
        count: surveys.length,
        formatted: formatNumber(surveys.length),
      })}
      filterLabel={t('home.filter')}
      filterOptions={[
        { value: 'all', label: t('home.filterAll') },
        { value: 'open', label: t('home.status.open') },
        { value: 'draft', label: t('home.status.draft') },
        { value: 'closed', label: t('home.status.closed') },
      ]}
      filterValue={statusFilter}
      onFilterChange={(value) => setStatusFilter(value as StatusFilter)}
      loading={loading}
      emptyLabel={t('home.empty')}
      createLabel={t('home.createSurvey')}
      // No row is added here: the survey only exists (and joins the list) once
      // the builder's Save creates it in the database.
      onCreate={() => navigate('/surveys/new', { state: { formName: t('surveyBuilder.newForm') } })}
      moreLabel={t('home.moreOptions')}
      actions={['results', 'edit', 'clone', 'archive', 'clear']}
      onResults={(id) => navigate(`/surveys/${id}/results`)}
      onItemClick={(id) => navigate(`/surveys/${id}/results`)}
      onEdit={(id) => {
        const survey = surveys.find((s) => s.id === id);
        navigate('/surveys/new', { state: { surveyId: id, formName: survey?.title ?? '' } });
      }}
      onArchive={(id) =>
        run(async () => {
          const updated = await updateSurveyStatus(id, 'archived');
          setSurveys((prev) => prev.map((s) => (s.id === id ? toSurveyRow(updated) : s)));
        }, 'home.archiveSuccess')
      }
      onClear={(id) =>
        run(async () => {
          await deleteSurvey(id);
          setSurveys((prev) => prev.filter((s) => s.id !== id));
        }, 'home.deleteSuccess')
      }
      onClone={(id) =>
        run(async () => {
          const original = allSurveys.find((s) => s.id === id);
          const copy = await cloneSurvey(id, original && copyTitle(original.title, t('common.copySuffix')));
          setSurveys((prev) => {
            const next = [...prev];
            const index = next.findIndex((s) => s.id === id);
            next.splice(index + 1, 0, toSurveyRow(copy));
            return next;
          });
        }, 'home.cloneSuccess')
      }
      items={surveys.map((survey) => {
        const style = STATUS_STYLES[survey.status];
        return {
          id: survey.id,
          title: survey.title,
          muted: survey.status === 'closed',
          meta: `${t('home.responseCount', {
            count: survey.responses,
            formatted: formatNumber(survey.responses),
          })} · ${t('home.updated')} ${formatRelativeTime(survey.updatedAt, i18n.language)}`,
          badge: { label: t(style.labelKey), dot: style.dot, text: style.text, bg: style.bg },
          fields: survey.fields,
        };
      })}
    />
  );
}
