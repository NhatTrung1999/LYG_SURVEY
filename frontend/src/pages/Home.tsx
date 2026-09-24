import { ClipboardList } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ListPage } from '@/components/common/ListPage';
import { useSurveysStore, type SurveyRow, type SurveyStatus } from '@/stores/surveys.store';

const STATUS_STYLES: Record<SurveyStatus, { labelKey: string; dot: string; text: string; bg: string }> = {
  open: { labelKey: 'home.status.open', dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50' },
  draft: { labelKey: 'home.status.draft', dot: 'bg-amber-500', text: 'text-amber-700', bg: 'bg-amber-50' },
  closed: { labelKey: 'home.status.closed', dot: 'bg-red-500', text: 'text-red-700', bg: 'bg-red-50' },
  // Never actually rendered here — archived surveys are filtered out of this
  // list and shown on the Archive page instead. Present only so this map
  // stays exhaustive over SurveyStatus.
  archived: { labelKey: 'home.status.closed', dot: 'bg-red-500', text: 'text-red-700', bg: 'bg-red-50' },
};

export default function Home() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const allSurveys = useSurveysStore((state) => state.surveys);
  const setSurveys = useSurveysStore((state) => state.setSurveys);
  const surveys = allSurveys.filter((survey) => survey.status !== 'archived');
  const formatNumber = (n: number) => new Intl.NumberFormat(`${i18n.language}-u-nu-latn`).format(n);

  return (
    <ListPage
      icon={ClipboardList}
      title={t('home.tabs.all')}
      countLabel={t('home.surveyCount', {
        count: surveys.length,
        formatted: formatNumber(surveys.length),
      })}
      filterLabel={t('home.filter')}
      createLabel={t('home.createSurvey')}
      onCreate={() => {
        const newSurvey: SurveyRow = {
          id: crypto.randomUUID(),
          title: t('surveyBuilder.newForm'),
          responses: 0,
          updatedAt: t('common.justNow'),
          status: 'draft',
        };
        setSurveys((prev) => [newSurvey, ...prev]);
        navigate('/surveys/new', { state: { surveyId: newSurvey.id, formName: newSurvey.title } });
      }}
      moreLabel={t('home.moreOptions')}
      actions={['archive', 'edit', 'clone', 'clear']}
      onEdit={(id) => {
        const survey = surveys.find((s) => s.id === id);
        navigate('/surveys/new', { state: { surveyId: id, formName: survey?.title ?? '' } });
      }}
      onArchive={(id) =>
        setSurveys((prev) =>
          prev.map((survey) =>
            survey.id === id ? { ...survey, status: 'archived', updatedAt: t('common.justNow') } : survey,
          ),
        )
      }
      onClear={(id) => setSurveys((prev) => prev.filter((survey) => survey.id !== id))}
      onClone={(id) =>
        setSurveys((prev) => {
          const index = prev.findIndex((survey) => survey.id === id);
          if (index === -1) return prev;
          const original = prev[index];
          const clone: SurveyRow = {
            ...original,
            id: crypto.randomUUID(),
            title: `${original.title} (${t('common.copySuffix')})`,
            updatedAt: t('common.justNow'),
          };
          const next = [...prev];
          next.splice(index + 1, 0, clone);
          return next;
        })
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
          })} · ${t('home.updated')} ${survey.updatedAt}`,
          badge: { label: t(style.labelKey), dot: style.dot, text: style.text, bg: style.bg },
        };
      })}
    />
  );
}
