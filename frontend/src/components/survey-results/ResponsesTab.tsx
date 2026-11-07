import { ChevronLeft, ChevronRight, Search, Trash2, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/components/ui/toast';
import { SURVEYOR_INFO_FIELDS } from '@/config/surveyorInfo';
import { DISPLAY_ONLY_TYPES, formatDuration } from '@/lib/surveyAnswers';
import {
  deleteResponse,
  getResponse,
  listResponses,
  type ResponseDetail,
  type ResponseListItem,
} from '@/services/survey-results.service';
import type { SurveyField } from '@/types/survey';
import { AnswerView } from './AnswerView';

const PAGE_SIZE = 20;

function infoLabel(key: string) {
  const f = SURVEYOR_INFO_FIELDS.find((x) => x.key === key);
  return f ? `${f.labels[0]} / ${f.labels[1]}` : key;
}

/** Who answered, in one line: "12345 · Nguyễn Văn A" (or "Anonymous"). */
function whoLine(info: Record<string, string> | null, anonymous: string) {
  if (!info) return anonymous;
  const parts = [info.Person_ID, info.Person_Name].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : Object.values(info).filter(Boolean).join(' · ') || anonymous;
}

interface ResponsesTabProps {
  surveyId: string;
  fields: SurveyField[];
  /** Called after a response is deleted, so the Summary numbers refresh. */
  onChanged: () => void;
}

export function ResponsesTab({ surveyId, fields, onChanged }: ResponsesTabProps) {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<{ total: number; items: ResponseListItem[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [detail, setDetail] = useState<ResponseDetail | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  // Debounce typing in the search box.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    listResponses(surveyId, { page, pageSize: PAGE_SIZE, search })
      .then((result) => {
        if (!cancelled) setData({ total: result.total, items: result.items });
      })
      .catch((error: unknown) => {
        if (!cancelled)
          toast.add({ title: error instanceof Error ? error.message : t('results.loadFailed'), type: 'error' });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [surveyId, page, search, reloadKey, t]);

  async function openDetail(responseId: string) {
    try {
      setDetail(await getResponse(surveyId, responseId));
    } catch (error) {
      toast.add({ title: error instanceof Error ? error.message : t('results.loadFailed'), type: 'error' });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteResponse(surveyId, deleteTarget);
      toast.add({ title: t('results.deleted'), type: 'success' });
      setDetail((d) => (d?.id === deleteTarget ? null : d));
      setLoading(true);
      setReloadKey((k) => k + 1);
      onChanged();
    } catch (error) {
      toast.add({ title: error instanceof Error ? error.message : t('home.actionFailed'), type: 'error' });
    } finally {
      setDeleteTarget(null);
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const dateFmt = (iso: string) =>
    new Date(iso).toLocaleString(i18n.language, { dateStyle: 'short', timeStyle: 'medium' });
  const answerable = fields.filter((f) => !DISPLAY_ONLY_TYPES.has(f.type));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex h-10 w-full max-w-sm items-center gap-2 rounded-lg border bg-background px-3">
          <Search className="size-4 text-muted-foreground" />
          <input
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setLoading(true);
            }}
            placeholder={t('results.searchPlaceholder')}
            className="h-full flex-1 bg-transparent text-sm outline-none"
          />
        </label>
        <p className="text-sm text-muted-foreground">
          {t('results.responseTotal', { count: data?.total ?? 0 })}
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">#</th>
              <th className="px-4 py-2.5 font-medium">{t('results.col.submittedAt')}</th>
              <th className="px-4 py-2.5 font-medium">{t('results.col.respondent')}</th>
              <th className="px-4 py-2.5 text-right font-medium">{t('results.col.elapsed')}</th>
              <th className="px-4 py-2.5 text-right font-medium">{t('results.col.answers')}</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading && !data
              ? Array.from({ length: 5 }, (_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="px-4 py-3">
                      <div className="h-4 animate-pulse rounded bg-muted" />
                    </td>
                  </tr>
                ))
              : data?.items.map((item, index) => (
                  <tr
                    key={item.id}
                    onClick={() => openDetail(item.id)}
                    className="cursor-pointer transition-colors hover:bg-muted/40"
                  >
                    <td className="px-4 py-2.5 text-muted-foreground tabular-nums">
                      {data.total - ((page - 1) * PAGE_SIZE + index)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">{dateFmt(item.submittedAt)}</td>
                    <td className="max-w-64 truncate px-4 py-2.5">
                      {whoLine(item.surveyorInfo, t('results.anonymous'))}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatDuration(item.elapsedSeconds)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {item.answerCount}/{answerable.length}
                    </td>
                    <td className="px-2 py-2.5">
                      <button
                        type="button"
                        aria-label={t('results.delete')}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(item.id);
                        }}
                        className="rounded p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
            {data && data.items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                  {search ? t('results.noMatch') : t('results.noResponses')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button
            variant="outline"
            size="icon"
            disabled={page <= 1}
            onClick={() => {
              setLoading(true);
              setPage((p) => p - 1);
            }}
            aria-label={t('fill.back')}
          >
            <ChevronLeft />
          </Button>
          <span className="tabular-nums">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            disabled={page >= totalPages}
            onClick={() => {
              setLoading(true);
              setPage((p) => p + 1);
            }}
            aria-label={t('fill.next')}
          >
            <ChevronRight />
          </Button>
        </div>
      )}

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-w-2xl">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle>{whoLine(detail.surveyorInfo, t('results.anonymous'))}</DialogTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  {dateFmt(detail.submittedAt)} · {t('results.col.elapsed')}: {formatDuration(detail.elapsedSeconds)}
                </p>
              </DialogHeader>
              <DialogBody className="flex flex-col gap-4">
                {detail.surveyorInfo && (
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg bg-muted/40 p-3 text-sm">
                    {Object.entries(detail.surveyorInfo).map(([k, v]) => (
                      <div key={k} className="contents">
                        <dt className="text-muted-foreground">{infoLabel(k)}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {answerable.map((field, i) => (
                  <div key={field.id} className="flex flex-col gap-1.5">
                    <p className="text-sm font-medium">
                      <span className="mr-1 text-muted-foreground">{i + 1}.</span>
                      {field.label || t('surveyBuilder.untitled')}
                    </p>
                    <AnswerView
                      surveyId={surveyId}
                      field={field}
                      value={detail.answers.find((a) => a.fieldId === field.id)?.value}
                    />
                  </div>
                ))}
                <div className="flex justify-end border-t pt-4">
                  <Button variant="outline" onClick={() => setDeleteTarget(detail.id)}>
                    <Trash2 />
                    {t('results.delete')}
                  </Button>
                </div>
              </DialogBody>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div>
              <AlertDialogTitle>{t('results.deleteTitle')}</AlertDialogTitle>
              <AlertDialogDescription>{t('results.deleteConfirm')}</AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">{t('common.no')}</Button>} />
            <Button variant="destructive" onClick={confirmDelete}>
              {t('common.yes')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
