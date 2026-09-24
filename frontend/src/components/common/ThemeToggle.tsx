import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getTheme, setTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useTranslation();
  const [theme, setThemeState] = useState(getTheme);

  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    setThemeState(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t('common.toggleTheme')}
      className={cn(
        'group flex h-9 shrink-0 items-center overflow-hidden rounded-full border bg-background px-2.5 shadow-sm transition-colors hover:bg-muted',
        className,
      )}
    >
      <span className="flex size-4 shrink-0 items-center justify-center">
        {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </span>
      <span className="max-w-0 overflow-hidden text-sm font-medium whitespace-nowrap opacity-0 transition-[max-width,opacity,margin-left] duration-500 ease-in-out group-hover:ml-2 group-hover:max-w-20 group-hover:opacity-100">
        {theme === 'dark' ? t('common.light') : t('common.dark')}
      </span>
    </button>
  );
}
