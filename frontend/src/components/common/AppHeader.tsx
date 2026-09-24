import { MessageSquareText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { UserMenu } from '@/components/common/UserMenu';
import { SidebarTrigger } from '@/components/ui/sidebar';

export function AppHeader() {
  const { t } = useTranslation();

  return (
    <div className="flex h-14 shrink-0 items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex shrink-0 items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-600/30 ring-1 ring-sky-600/20">
            <MessageSquareText className="size-5" strokeWidth={1.5} />
          </span>
          <span className="hidden truncate text-lg leading-tight font-bold tracking-tight text-foreground sm:inline">
            {t('login.brand')}
          </span>
        </div>
        <SidebarTrigger className="rounded-full border bg-background p-2.5 shadow-sm [&_svg]:size-5 md:hidden" />
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher
          expandOnHover
          className="border-border bg-background text-foreground shadow-sm hover:bg-muted"
        />
        <UserMenu />
      </div>
    </div>
  );
}
