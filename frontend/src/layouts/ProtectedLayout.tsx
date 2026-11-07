import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import { AppHeader } from '@/components/common/AppHeader';
import { AppSidebar } from '@/components/common/AppSidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { toast } from '@/components/ui/toast';
import { useSurveysStore } from '@/stores/surveys.store';

export default function ProtectedLayout() {
  const { t, i18n } = useTranslation();
  const fetchSurveys = useSurveysStore((state) => state.fetchSurveys);

  // Load the survey list once after login; every list page reads from the store.
  useEffect(() => {
    fetchSurveys(i18n.language).catch((error: unknown) => {
      toast.add({
        title: error instanceof Error ? error.message : t('home.loadFailed'),
        type: 'error',
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on mount
  }, []);

  return (
    <SidebarProvider
      defaultOpen={false}
      className="relative isolate h-svh min-h-0 flex-col gap-2 overflow-hidden bg-blue-50 p-2 dark:bg-background"
      style={{ '--sidebar-width': '19rem', '--sidebar-width-icon': '3.75rem' } as React.CSSProperties}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 -left-24 size-96 rounded-full bg-sky-300/30 blur-3xl dark:bg-sky-500/10" />
        <div className="absolute top-1/3 -right-40 size-128 rounded-full bg-cyan-300/25 blur-3xl dark:bg-cyan-500/10" />
        <div className="absolute -bottom-40 left-1/4 size-104 rounded-full bg-indigo-200/25 blur-3xl dark:bg-indigo-500/10" />
      </div>
      <AppHeader />
      <div
        className="relative flex min-h-0 flex-1 gap-2 overflow-hidden"
        style={{ contain: 'layout' }}
      >
        <AppSidebar />
        <SidebarInset className="m-2 overflow-hidden rounded-2xl border bg-background shadow-sm">
          <div className="flex flex-1 flex-col overflow-y-auto">
            <Outlet />
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
