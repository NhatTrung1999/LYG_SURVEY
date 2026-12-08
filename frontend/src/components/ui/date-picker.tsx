import { Popover } from '@base-ui/react/popover';
import { CalendarDays, X } from 'lucide-react';
import { useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { enUS, id as idLocale, vi, zhCN } from 'react-day-picker/locale';
import 'react-day-picker/style.css';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

/*
 * Date (and optional time) picker that follows the app language, unlike the
 * browser's <input type="date">, whose calendar always uses the browser's /
 * Windows' language. Value format matches the native inputs so stored answers
 * stay the same: "YYYY-MM-DD", or "YYYY-MM-DDTHH:mm" with `withTime`.
 */

// date-fns has no Burmese locale: rules (week start) fall back to English,
// while every visible name comes from Intl below, which does know Burmese.
const DATE_LOCALES = { vi, en: enUS, zh: zhCN, id: idLocale, my: enUS } as const;

const pad = (n: number) => String(n).padStart(2, '0');

function parseValue(value: string | null | undefined): Date | undefined {
  const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return undefined;
  return new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
}

function toValue(date: Date, withTime: boolean) {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return withTime ? `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}` : day;
}

export interface DatePickerProps {
  value: string | null | undefined;
  onChange: (value: string) => void;
  withTime?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
}

export function DatePicker({ value, onChange, withTime = false, disabled, invalid, className }: DatePickerProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as keyof typeof DATE_LOCALES;
  const locale = DATE_LOCALES[lang] ?? enUS;
  const selected = parseValue(value);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<Date>(selected ?? new Date());

  const display = selected
    ? new Intl.DateTimeFormat(i18n.language, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: false } : {}),
      }).format(selected)
    : '';
  const placeholder = withTime ? t('datePicker.placeholderDateTime') : t('datePicker.placeholder');

  function pick(day: Date | undefined) {
    if (!day) return;
    const next = new Date(day);
    // Keep the chosen time when only the day changes.
    if (withTime) next.setHours(selected?.getHours() ?? 0, selected?.getMinutes() ?? 0);
    onChange(toValue(next, withTime));
    if (!withTime) setOpen(false);
  }

  function setTime(hours: number, minutes: number) {
    const base = selected ?? new Date();
    const next = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hours, minutes);
    onChange(toValue(next, withTime));
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setMonth(selected ?? new Date());
      }}
    >
      <Popover.Trigger
        disabled={disabled}
        className={cn(
          'flex h-10 w-full items-center gap-2 rounded-lg border bg-background px-3 text-left text-sm outline-none',
          'focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20',
          'disabled:cursor-not-allowed disabled:bg-muted/40',
          invalid && 'border-red-400',
          className,
        )}
      >
        <span className={cn('flex-1 truncate tabular-nums', !display && 'text-muted-foreground')}>
          {display || placeholder}
        </span>
        <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner className="z-50" side="bottom" align="start" sideOffset={4}>
          <Popover.Popup className="rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg outline-none">
            <DayPicker
              mode="single"
              selected={selected}
              onSelect={pick}
              month={month}
              onMonthChange={setMonth}
              locale={locale}
              formatters={{
                formatCaption: (date) =>
                  new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(date),
                formatWeekdayName: (date) =>
                  new Intl.DateTimeFormat(i18n.language, { weekday: 'short' }).format(date),
              }}
              className="lyg-date-picker"
            />

            {withTime && (
              <div className="mt-2 flex items-center gap-2 border-t pt-3 text-sm">
                <span className="text-muted-foreground">{t('datePicker.time')}</span>
                <select
                  aria-label={t('datePicker.hour')}
                  value={selected?.getHours() ?? 0}
                  onChange={(e) => setTime(+e.target.value, selected?.getMinutes() ?? 0)}
                  className="h-8 rounded-md border bg-background px-2 tabular-nums"
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {pad(h)}
                    </option>
                  ))}
                </select>
                <span>:</span>
                <select
                  aria-label={t('datePicker.minute')}
                  value={selected?.getMinutes() ?? 0}
                  onChange={(e) => setTime(selected?.getHours() ?? 0, +e.target.value)}
                  className="h-8 rounded-md border bg-background px-2 tabular-nums"
                >
                  {Array.from({ length: 60 }, (_, m) => (
                    <option key={m} value={m}>
                      {pad(m)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="mt-3 flex items-center justify-between border-t pt-2 text-sm">
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
                {t('datePicker.clear')}
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setMonth(now);
                    pick(withTime ? now : new Date(now.getFullYear(), now.getMonth(), now.getDate()));
                    if (withTime) onChange(toValue(now, true));
                  }}
                  className="rounded-md px-2 py-1 font-medium text-blue-600 hover:bg-muted dark:text-blue-400"
                >
                  {withTime ? t('datePicker.now') : t('datePicker.today')}
                </button>
                {withTime && (
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-md bg-blue-600 px-3 py-1 font-medium text-white hover:bg-blue-700"
                  >
                    {t('datePicker.done')}
                  </button>
                )}
              </div>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
