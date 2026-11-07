import { Download, Paperclip, Star } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/ui/toast';
import { formatFileSize, stringList, type AnswerValue, type UploadedFile } from '@/lib/surveyAnswers';
import { downloadUploadedFile } from '@/services/survey-results.service';
import type { SurveyField } from '@/types/survey';

function asRecord(value: AnswerValue): Record<string, string | string[]> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function FileList({ surveyId, files }: { surveyId: string; files: UploadedFile[] }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState<string | null>(null);

  async function download(file: UploadedFile) {
    setBusy(file.fileId);
    try {
      await downloadUploadedFile(surveyId, file.fileId, file.name);
    } catch (error) {
      toast.add({ title: error instanceof Error ? error.message : t('results.downloadFailed'), type: 'error' });
    } finally {
      setBusy(null);
    }
  }

  return (
    <ul className="flex flex-col divide-y rounded-lg border text-sm">
      {files.map((file) => (
        <li key={file.fileId} className="flex items-center gap-2 px-3 py-2">
          <Paperclip className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate">{file.name}</span>
          <span className="shrink-0 text-xs text-muted-foreground">{formatFileSize(file.size)}</span>
          <button
            type="button"
            onClick={() => download(file)}
            disabled={busy === file.fileId}
            aria-label={t('results.download')}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
          >
            <Download className="size-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Read-only display of one stored answer, by field type. */
export function AnswerView({ surveyId, field, value }: { surveyId: string; field: SurveyField; value: AnswerValue }) {
  const { t } = useTranslation();
  if (value === undefined || value === null || value === '') {
    return <p className="text-sm text-muted-foreground">{t('results.notAnswered')}</p>;
  }

  switch (field.type) {
    case 'signature':
      return typeof value === 'string' && value.startsWith('data:image/') ? (
        <img src={value} alt={t('results.signature')} className="h-28 rounded-lg border bg-white object-contain" />
      ) : null;

    case 'upload':
      return Array.isArray(value) ? <FileList surveyId={surveyId} files={value as UploadedFile[]} /> : null;

    case 'starRating':
    case 'scaleRating':
      return (
        <p className="flex items-center gap-1 text-sm">
          {field.type === 'starRating' && <Star className="size-4 fill-amber-400 text-amber-400" />}
          {String(value)} / 5
        </p>
      );

    case 'options': {
      const v = asRecord(value);
      return <p className="text-sm">{[v.option, v.subOption].filter(Boolean).join(' / ')}</p>;
    }

    case 'inputTable':
    case 'evaluateImportant':
      return (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          {Object.entries(asRecord(value)).map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd>{Array.isArray(v) ? v.join(', ') : v}</dd>
            </div>
          ))}
        </dl>
      );

    default:
      return (
        <p className="whitespace-pre-line wrap-break-word text-sm">
          {Array.isArray(value) ? stringList(value).join(', ') : String(value)}
        </p>
      );
  }
}
