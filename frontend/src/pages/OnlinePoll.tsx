import { BarChart3 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ListPage } from '@/components/common/ListPage';
import { createId } from '@/lib/utils';

type PollStatus = 'open' | 'draft' | 'closed';

interface PollRow {
  id: string;
  title: string;
  responses: number;
  updatedAt: string;
  status: PollStatus;
}

// Placeholder data until the poll API exists.
const MOCK_POLLS: PollRow[] = [
  {
    id: '1',
    title: 'Bình chọn địa điểm team building 2026',
    responses: 214,
    updatedAt: '1 giờ trước',
    status: 'open',
  },
  {
    id: '2',
    title: 'Khảo sát nhanh mức độ hài lòng bữa trưa',
    responses: 89,
    updatedAt: '3 giờ trước',
    status: 'open',
  },
  {
    id: '3',
    title: 'Bình chọn logo nội bộ mới',
    responses: 0,
    updatedAt: '2 ngày trước',
    status: 'draft',
  },
  {
    id: '4',
    title: 'Khảo sát nhanh sau sự kiện tháng 7',
    responses: 156,
    updatedAt: '2 tuần trước',
    status: 'closed',
  },
];

const STATUS_STYLES: Record<PollStatus, { labelKey: string; dot: string; text: string; bg: string }> = {
  open: { labelKey: 'home.status.open', dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50' },
  draft: { labelKey: 'home.status.draft', dot: 'bg-amber-500', text: 'text-amber-700', bg: 'bg-amber-50' },
  closed: { labelKey: 'home.status.closed', dot: 'bg-red-500', text: 'text-red-700', bg: 'bg-red-50' },
};

export default function OnlinePoll() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [polls, setPolls] = useState(MOCK_POLLS);
  const formatNumber = (n: number) => new Intl.NumberFormat(`${i18n.language}-u-nu-latn`).format(n);

  return (
    <ListPage
      icon={BarChart3}
      title={t('sidebar.onlinePoll')}
      countLabel={t('onlinePoll.count', { formatted: formatNumber(polls.length) })}
      filterLabel={t('home.filter')}
      createLabel={t('onlinePoll.create')}
      onCreate={() => navigate('/polls/new')}
      moreLabel={t('home.moreOptions')}
      actions={['edit', 'clone', 'clear']}
      onEdit={(id) => {
        const poll = polls.find((p) => p.id === id);
        navigate('/polls/new', { state: { formName: poll?.title ?? '' } });
      }}
      onClear={(id) => setPolls((prev) => prev.filter((poll) => poll.id !== id))}
      onClone={(id) =>
        setPolls((prev) => {
          const index = prev.findIndex((poll) => poll.id === id);
          if (index === -1) return prev;
          const original = prev[index];
          const clone: PollRow = {
            ...original,
            id: createId(),
            title: `${original.title} (${t('common.copySuffix')})`,
            updatedAt: t('common.justNow'),
          };
          const next = [...prev];
          next.splice(index + 1, 0, clone);
          return next;
        })
      }
      items={polls.map((poll) => {
        const style = STATUS_STYLES[poll.status];
        return {
          id: poll.id,
          title: poll.title,
          muted: poll.status === 'closed',
          meta: `${t('home.responseCount', {
            count: poll.responses,
            formatted: formatNumber(poll.responses),
          })} · ${t('home.updated')} ${poll.updatedAt}`,
          badge: { label: t(style.labelKey), dot: style.dot, text: style.text, bg: style.bg },
        };
      })}
    />
  );
}
