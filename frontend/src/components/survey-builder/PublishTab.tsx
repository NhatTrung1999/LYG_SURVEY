import { CircleStop, Copy, Download, ExternalLink, Link2, Rocket, Settings, TriangleAlert } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { SlidingToggle as ToggleGroup } from '@/components/ui/sliding-toggle';
import { toast } from '@/components/ui/toast';
import { SURVEYOR_INFO_FIELDS } from '@/config/surveyorInfo';
import { copyText } from '@/lib/utils';
import { surveyShareUrl } from '@/services/public-survey.service';
import type { SurveyStatus } from '@/stores/surveys.store';
import type { PublishSettings } from '@/types/survey';

function SectionHeader({ icon: Icon, title, description }: { icon: typeof Link2; title: string; description: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
        <Icon className="size-5" />
      </span>
      <div>
        <p className="text-base font-semibold text-foreground">{title}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <p className="text-sm font-medium text-foreground">{label}</p>
      {children}
    </div>
  );
}

function CheckboxChip({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <label
      className={`flex items-center gap-2 text-sm font-medium text-foreground ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
    >
      <Checkbox checked={checked} onCheckedChange={onChange} disabled={disabled} />
      {label}
    </label>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

// <input type="datetime-local"> works in local time without a zone suffix.
function toLocalInputValue(iso: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function defaultEndDate() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  d.setHours(23, 59, 0, 0);
  return d.toISOString();
}

const STATUS_BADGE: Record<SurveyStatus, string> = {
  open: 'bg-emerald-50 text-emerald-700',
  draft: 'bg-amber-50 text-amber-700',
  closed: 'bg-red-50 text-red-700',
  archived: 'bg-slate-100 text-slate-600',
};

interface PublishTabProps {
  title: string;
  /** DB id once the survey has been saved; null for a never-saved form. */
  surveyId: string | null;
  status: SurveyStatus;
  settings: PublishSettings;
  onChange: (next: PublishSettings) => void;
  /** Builder has changes not in the database yet. */
  dirty: boolean;
  busy: boolean;
  /**
   * Survey is open or has responses: only visibility and the end date can
   * still change (see isContentLocked); the other settings are read-only.
   */
  locked: boolean;
  onPublish: () => void;
  onCloseSurvey: () => void;
}

export function PublishTab({
  title,
  surveyId,
  status,
  settings,
  onChange,
  dirty,
  busy,
  locked,
  onPublish,
  onCloseSurvey,
}: PublishTabProps) {
  const { t } = useTranslation();
  const qrRef = useRef<HTMLCanvasElement>(null);
  const shareUrl = surveyId ? surveyShareUrl(surveyId) : null;

  const set = <K extends keyof PublishSettings>(key: K, value: PublishSettings[K]) =>
    onChange({ ...settings, [key]: value });

  const yesNo = [
    { value: 'yes' as const, label: t('surveyBuilder.properties.yes') },
    { value: 'no' as const, label: t('surveyBuilder.properties.no') },
  ];
  const toYesNo = (v: boolean) => (v ? ('yes' as const) : ('no' as const));
  // Options of a setting that becomes read-only once the survey is locked.
  const lockable = <V extends string>(options: { value: V; label: string }[]) =>
    options.map((option) => ({ ...option, disabled: locked }));

  async function handleCopy() {
    if (!shareUrl) return;
    try {
      await copyText(shareUrl);
      toast.add({ title: t('surveyBuilder.publish.linkCopied'), type: 'success' });
    } catch {
      toast.add({ title: t('surveyBuilder.publish.copyFailed'), type: 'error' });
    }
  }

  function handleDownloadQr() {
    const canvas = qrRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `${(title || 'survey').replace(/[\\/:*?"<>|]+/g, '_')}-QR.png`;
    link.click();
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-5">
        {/* Status + publish / close */}
        <div className="flex flex-col gap-4 rounded-2xl border bg-background p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <SectionHeader
                icon={Rocket}
                title={t('surveyBuilder.publish.statusTitle')}
                description={t(`surveyBuilder.publish.statusDesc.${status}`)}
              />
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_BADGE[status]}`}>
                {t(`home.status.${status}`)}
              </span>
            </div>
            {status === 'open' ? (
              <Button variant="outline" onClick={onCloseSurvey} disabled={busy}>
                <CircleStop />
                {t('surveyBuilder.publish.closeSurvey')}
              </Button>
            ) : (
              <Button onClick={onPublish} disabled={busy}>
                <Rocket />
                {dirty ? t('surveyBuilder.publish.saveAndPublish') : t('surveyBuilder.publish.publish')}
              </Button>
            )}
          </div>
          {status === 'open' && dirty && <Notice>{t('surveyBuilder.publish.openWithUnsaved')}</Notice>}
        </div>

        {/* Share link + QR */}
        <div className="flex flex-col gap-5 rounded-2xl border bg-background p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <SectionHeader
              icon={Link2}
              title={t('surveyBuilder.publish.shareLinks')}
              description={t('surveyBuilder.publish.shareLinksDesc')}
            />
            <ToggleGroup
              value={settings.visibility}
              onChange={(v) => set('visibility', v)}
              options={[
                { value: 'public', label: t('surveyBuilder.publish.public') },
                { value: 'private', label: t('surveyBuilder.publish.private') },
              ]}
            />
          </div>

          {shareUrl ? (
            <>
              {status !== 'open' && <Notice>{t('surveyBuilder.publish.linkInactive')}</Notice>}
              <div className="flex items-center gap-2 rounded-xl border bg-muted/30 px-4 py-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-background text-muted-foreground">
                  <Link2 className="size-3.5" />
                </span>
                <span className="flex-1 truncate text-sm font-medium text-blue-600">{shareUrl}</span>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label={t('surveyBuilder.publish.copyLink')}
                  className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                >
                  <Copy className="size-3.5" />
                </button>
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t('surveyBuilder.publish.openLink')}
                  className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                >
                  <ExternalLink className="size-3.5" />
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-muted/20 p-4">
                <div className="rounded-lg border bg-white p-2 shadow-sm">
                  <QRCodeCanvas ref={qrRef} value={shareUrl} size={112} marginSize={1} />
                </div>
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="flex items-center gap-2 rounded-lg border bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-muted"
                >
                  <Download className="size-4" />
                  {t('surveyBuilder.publish.downloadQr')}
                </button>
              </div>
            </>
          ) : (
            <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
              {t('surveyBuilder.publish.saveForLink')}
            </p>
          )}

          <div className="overflow-hidden rounded-xl border">
            <SettingRow label={t('surveyBuilder.publish.checkInOut')}>
              <ToggleGroup
                value={toYesNo(settings.checkInOutEnabled)}
                onChange={(v) => set('checkInOutEnabled', v === 'yes')}
                options={lockable(yesNo)}
              />
            </SettingRow>
          </div>
          {settings.checkInOutEnabled && (
            <p className="text-sm text-muted-foreground">{t('surveyBuilder.publish.checkInComingSoon')}</p>
          )}
        </div>

        {/* Respondent settings */}
        <div className="flex flex-col gap-5 rounded-2xl border bg-background p-6 shadow-sm">
          <SectionHeader
            icon={Settings}
            title={t('surveyBuilder.publish.setting')}
            description={t('surveyBuilder.publish.settingDesc')}
          />

          <div className="divide-y overflow-hidden rounded-xl border">
            <SettingRow label={`1. ${t('surveyBuilder.publish.whoFillOut')}`}>
              <ToggleGroup
                value={settings.whoFillOut}
                onChange={(v) => set('whoFillOut', v)}
                options={lockable<PublishSettings['whoFillOut']>([
                  { value: 'anonymous', label: t('surveyBuilder.publish.anonymous') },
                  { value: 'lyGroup', label: t('surveyBuilder.publish.lyGroup') },
                  { value: 'lygApp', label: t('surveyBuilder.publish.lygApp') },
                ])}
              />
            </SettingRow>
            {settings.whoFillOut === 'lyGroup' && (
              <div className="px-4 py-3">
                <p className="mb-2 text-sm font-semibold">1.1. {t('surveyBuilder.publish.surveyorInfoTitle')}</p>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {SURVEYOR_INFO_FIELDS.map(({ key }) => (
                    <CheckboxChip
                      key={key}
                      label={key}
                      disabled={locked}
                      checked={settings.surveyorInfoFields.includes(key)}
                      onChange={(checked) =>
                        set(
                          'surveyorInfoFields',
                          // Keep the canonical order regardless of click order.
                          SURVEYOR_INFO_FIELDS.map((f) => f.key).filter((k) =>
                            k === key ? checked : settings.surveyorInfoFields.includes(k),
                          ),
                        )
                      }
                    />
                  ))}
                </div>
              </div>
            )}
            {settings.whoFillOut === 'lygApp' && (
              <p className="px-4 py-3 text-sm text-muted-foreground">{t('surveyBuilder.publish.lygAppHint')}</p>
            )}
            <SettingRow label={`2. ${t('surveyBuilder.publish.displayElapsedTime')}`}>
              <ToggleGroup
                value={toYesNo(settings.displayElapsedTime)}
                onChange={(v) => set('displayElapsedTime', v === 'yes')}
                options={lockable(yesNo)}
              />
            </SettingRow>
            <SettingRow label={`3. ${t('surveyBuilder.publish.surveyEndTime')}`}>
              <ToggleGroup
                value={toYesNo(settings.showEndTime)}
                onChange={(v) =>
                  onChange({
                    ...settings,
                    showEndTime: v === 'yes',
                    endDate: v === 'yes' ? (settings.endDate ?? defaultEndDate()) : null,
                  })
                }
                options={yesNo}
              />
            </SettingRow>
            {settings.showEndTime && (
              <div className="px-4 py-3">
                <input
                  type="datetime-local"
                  value={toLocalInputValue(settings.endDate)}
                  onChange={(e) =>
                    set('endDate', e.target.value ? new Date(e.target.value).toISOString() : null)
                  }
                  className="h-10 w-full max-w-xs rounded-lg border bg-background px-3 text-sm text-blue-600"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
