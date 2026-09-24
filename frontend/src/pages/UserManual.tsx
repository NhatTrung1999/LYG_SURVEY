import { BookOpen } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GuideViewerDialog } from '@/components/common/GuideViewerDialog';
import { ListPage } from '@/components/common/ListPage';

interface GuideRow {
  id: string;
  title: string;
  category: string;
  readMinutes: number;
  pdfUrl: string;
}

// Placeholder data until the guide content API exists — PDFs are static
// assets in public/guides for now.
const MOCK_GUIDES: GuideRow[] = [
  {
    id: '1',
    title: 'Bắt đầu với Hệ thống Quản lý Khảo sát',
    category: 'Cơ bản',
    readMinutes: 3,
    pdfUrl: '/guides/guide-1.pdf',
  },
  {
    id: '2',
    title: 'Cách tạo một khảo sát mới',
    category: 'Cơ bản',
    readMinutes: 5,
    pdfUrl: '/guides/guide-2.pdf',
  },
  {
    id: '3',
    title: 'Quản lý mẫu khảo sát trong Ngân hàng khảo sát',
    category: 'Nâng cao',
    readMinutes: 4,
    pdfUrl: '/guides/guide-3.pdf',
  },
  {
    id: '4',
    title: 'Xuất báo cáo và phân tích kết quả',
    category: 'Nâng cao',
    readMinutes: 6,
    pdfUrl: '/guides/guide-4.pdf',
  },
  {
    id: '5',
    title: 'Lưu trữ và khôi phục khảo sát',
    category: 'Cơ bản',
    readMinutes: 2,
    pdfUrl: '/guides/guide-5.pdf',
  },
];

export default function UserManual() {
  const { t, i18n } = useTranslation();
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(null);
  const formatNumber = (n: number) => new Intl.NumberFormat(`${i18n.language}-u-nu-latn`).format(n);
  const selectedGuide = MOCK_GUIDES.find((guide) => guide.id === selectedGuideId) ?? null;

  return (
    <>
      <ListPage
        icon={BookOpen}
        title={t('sidebar.userManual')}
        countLabel={t('userManual.count', { formatted: formatNumber(MOCK_GUIDES.length) })}
        filterLabel={t('home.filter')}
        onItemClick={setSelectedGuideId}
        items={MOCK_GUIDES.map((guide) => ({
          id: guide.id,
          title: guide.title,
          meta: `${guide.category} · ${t('userManual.readTime', { formatted: formatNumber(guide.readMinutes) })}`,
        }))}
      />
      <GuideViewerDialog
        open={selectedGuide !== null}
        onOpenChange={(open) => !open && setSelectedGuideId(null)}
        title={selectedGuide?.title}
        pdfUrl={selectedGuide?.pdfUrl}
      />
    </>
  );
}
