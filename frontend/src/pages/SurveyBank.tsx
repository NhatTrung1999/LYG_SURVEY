import { Layers } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { copyTitle } from '@/lib/copyTitle';
import { ListPage } from '@/components/common/ListPage';
import { createId, formatRelativeTime } from '@/lib/utils';
import { useSurveysStore, type SurveyRow } from '@/stores/surveys.store';

export default function SurveyBank() {
  const { t, i18n } = useTranslation();
  const setSurveys = useSurveysStore((state) => state.setSurveys);
  const templates = useSurveysStore((state) => state.surveys).filter(
    (survey) => survey.status === 'archived' && survey.visibility === 'public',
  );
  const formatNumber = (n: number) => new Intl.NumberFormat(`${i18n.language}-u-nu-latn`).format(n);
  const style = { dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50' };

  return (
    <ListPage
      icon={Layers}
      title={t('sidebar.surveyBank')}
      countLabel={t('surveyBank.count', { formatted: formatNumber(templates.length) })}
      filterLabel={t('home.filter')}
      moreLabel={t('home.moreOptions')}
      actions={['preview', 'clone']}
      onClone={(id) =>
        setSurveys((prev) => {
          const index = prev.findIndex((survey) => survey.id === id);
          if (index === -1) return prev;
          const original = prev[index];
          const clone: SurveyRow = {
            ...original,
            id: createId(),
            persisted: false,
            title: copyTitle(original.title, t('common.copySuffix')),
            updatedAt: new Date().toISOString(),
          };
          const next = [...prev];
          next.splice(index + 1, 0, clone);
          return next;
        })
      }
      items={templates.map((template) => ({
        id: template.id,
        title: template.title,
        meta: `${t('home.responseCount', {
          count: template.responses,
          formatted: formatNumber(template.responses),
        })} · ${t('home.updated')} ${formatRelativeTime(template.updatedAt, i18n.language)}`,
        badge: { label: t('surveyBank.status.public'), ...style },
        fields: template.fields,
      }))}
    />
  );
}
