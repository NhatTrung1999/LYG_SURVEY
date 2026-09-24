import { Copy, Download, Link2, QrCode } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Checkbox } from '@/components/ui/checkbox';
import { SlidingToggle } from '@/components/ui/sliding-toggle';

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

function CheckboxChip({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
      <Checkbox checked={checked} onCheckedChange={onChange} />
      {label}
    </label>
  );
}

// These are fixed internal field identifiers from the reference tool —
// intentionally not translated, same as LY GROUP / LYG APP.
const SURVEYOR_FIELDS = ['Person_ID', 'Person_Name', 'Department_Name', 'Factory'];

// This whole tab is UI-only for now — no real share link, QR code, or
// settings are wired up to a backend yet.
const PLACEHOLDER_SHARE_LINK = 'http://erp.lacty.com.vn:8000/svm/#surveyOnline/new';

export function PollPublishTab() {
  const { t } = useTranslation();
  const [fillBy, setFillBy] = useState<'lyGroup' | 'lygApp'>('lyGroup');
  const [surveyorFields, setSurveyorFields] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(SURVEYOR_FIELDS.map((field) => [field, true])),
  );

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-5">
        <div className="flex flex-col gap-5 rounded-2xl border bg-background p-6 shadow-sm">
          <SectionHeader
            icon={Link2}
            title={t('surveyBuilder.publish.shareLinks')}
            description={t('surveyBuilder.publish.shareLinksDesc')}
          />

          <div className="flex items-center gap-2 rounded-xl border bg-muted/30 px-4 py-2.5">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-background text-muted-foreground">
              <Link2 className="size-3.5" />
            </span>
            <span className="flex-1 truncate text-sm font-medium text-blue-600">{PLACEHOLDER_SHARE_LINK}</span>
            <button
              type="button"
              aria-label={t('surveyBuilder.publish.copyLink')}
              className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
            >
              <Copy className="size-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-muted/20 p-4">
            <div className="flex size-24 shrink-0 items-center justify-center rounded-lg border bg-background shadow-sm">
              <QrCode className="size-14 text-foreground" />
            </div>
            <button
              type="button"
              className="flex items-center gap-2 rounded-lg border bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-muted"
            >
              <Download className="size-4" />
              {t('surveyBuilder.publish.downloadQr')}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-5 rounded-2xl border bg-background p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-foreground">{t('surveyBuilder.publish.whoFillOut')}</p>
            <SlidingToggle
              value={fillBy}
              onChange={setFillBy}
              options={[
                { value: 'lyGroup', label: t('surveyBuilder.publish.lyGroup') },
                { value: 'lygApp', label: t('surveyBuilder.publish.lygApp') },
              ]}
            />
          </div>

          {fillBy === 'lyGroup' && (
            <div>
              <p className="mb-2 text-sm font-semibold">1.1. {t('surveyBuilder.publish.surveyorInfoTitle')}</p>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {SURVEYOR_FIELDS.map((field) => (
                  <CheckboxChip
                    key={field}
                    label={field}
                    checked={surveyorFields[field] ?? false}
                    onChange={(checked) => setSurveyorFields((prev) => ({ ...prev, [field]: checked }))}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
