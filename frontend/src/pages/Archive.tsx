import { Archive as ArchiveIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { copyTitle } from '@/lib/copyTitle';
import { ListPage } from '@/components/common/ListPage';
import { createId, formatRelativeTime } from '@/lib/utils';
import { useSurveysStore, type SurveyRow } from '@/stores/surveys.store';

export default function Archive() {
  const { t, i18n } = useTranslation();
  const setSurveys = useSurveysStore((state) => state.setSurveys);
  const archived = useSurveysStore((state) => state.surveys).filter((survey) => survey.status === 'archived');
  const formatNumber = (n: number) => new Intl.NumberFormat(`${i18n.language}-u-nu-latn`).format(n);
  const style = { dot: 'bg-slate-400', text: 'text-slate-600', bg: 'bg-slate-100' };

  return (
    <ListPage
      icon={ArchiveIcon}
      title={t('sidebar.archive')}
      countLabel={t('archive.count', { formatted: formatNumber(archived.length) })}
      filterLabel={t('home.filter')}
      moreLabel={t('home.moreOptions')}
      actions={['preview', 'private', 'clone', 'clear']}
      onClear={(id) => setSurveys((prev) => prev.filter((survey) => survey.id !== id))}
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
            visibility: 'private',
          };
          const next = [...prev];
          next.splice(index + 1, 0, clone);
          return next;
        })
      }
      onTogglePrivate={(id) =>
        setSurveys((prev) =>
          prev.map((survey) =>
            survey.id === id
              ? { ...survey, visibility: survey.visibility === 'public' ? 'private' : 'public' }
              : survey,
          ),
        )
      }
      items={archived.map((item) => ({
        id: item.id,
        title: item.title,
        meta: `${t('home.responseCount', {
          count: item.responses,
          formatted: formatNumber(item.responses),
        })} · ${t('archive.archivedAt')} ${formatRelativeTime(item.updatedAt, i18n.language)}`,
        badge: { label: t('home.status.archived'), ...style },
        fields: item.fields,
        private: item.visibility !== 'public',
      }))}
    />
  );
}
