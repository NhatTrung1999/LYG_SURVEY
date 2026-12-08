import { CalendarClock, CircleCheck, ClipboardList, LockKeyhole, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { FieldInput } from '@/components/survey-fill/FieldInput';
import { RespondentBar, RespondentLogin } from '@/components/survey-fill/RespondentLogin';
import { Button } from '@/components/ui/button';
import { SURVEYOR_INFO_FIELDS } from '@/config/surveyorInfo';
import { backgroundStyle } from '@/lib/surveyBackground';
import { DISPLAY_ONLY_TYPES, isAnswered, type AnswerValue } from '@/lib/surveyAnswers';
import { cn } from '@/lib/utils';
import { ApiError } from '@/services/api';
import {
  getPublicSurvey,
  submitSurveyResponse,
  uploadSurveyFile,
  type PublicSurveyDto,
} from '@/services/public-survey.service';
import { fromFieldDto } from '@/services/survey.service';
import { useAuthStore } from '@/stores/auth.store';
import type { SurveyField } from '@/types/survey';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; reason: 'notFound' | 'closed' | 'failed' }
  | { kind: 'ready'; survey: PublicSurveyDto; fields: SurveyField[] };

/** One step of the form: some fields, and whether the surveyor-info block shows. */
interface Screen {
  fields: SurveyField[];
  showInfo: boolean;
}

/** Classic layout: pages split at each pageBreak (the break itself is dropped). */
function classicScreens(fields: SurveyField[]): Screen[] {
  const pages: SurveyField[][] = [[]];
  for (const field of fields) {
    if (field.type === 'pageBreak') pages.push([]);
    else pages[pages.length - 1].push(field);
  }
  return pages
    .filter((page, i) => page.length > 0 || i === 0)
    .map((page, i) => ({ fields: page, showInfo: i === 0 }));
}

/**
 * Card layout: one question per screen (pageBreaks are ignored). Headings,
 * paragraphs, images... ride along with the question that follows them;
 * any left after the last question join the last screen. Surveyor info, when
 * asked for, is its own first screen.
 */
function cardScreens(fields: SurveyField[], hasInfo: boolean): Screen[] {
  const screens: Screen[] = hasInfo ? [{ fields: [], showInfo: true }] : [];
  let pending: SurveyField[] = [];
  for (const field of fields) {
    if (field.type === 'pageBreak') continue;
    if (DISPLAY_ONLY_TYPES.has(field.type)) {
      pending.push(field);
      continue;
    }
    screens.push({ fields: [...pending, field], showInfo: false });
    pending = [];
  }
  if (pending.length > 0) {
    if (screens.length > 0) screens[screens.length - 1].fields.push(...pending);
    else screens.push({ fields: pending, showInfo: false });
  }
  return screens.length > 0 ? screens : [{ fields: [], showInfo: false }];
}

function secondsSince(timestamp: number) {
  return Math.max(0, Math.round((Date.now() - timestamp) / 1000));
}

function formatElapsed(seconds: number) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function StatusScreen({ icon: Icon, title, description, action }: {
  icon: typeof LockKeyhole;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border bg-background px-6 py-12 text-center shadow-sm">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted">
        <Icon className="size-6 text-muted-foreground" />
      </span>
      <p className="text-lg font-semibold">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}

/** Public page respondents open from a shared link: /s/:id (no login). */
export default function FillSurvey() {
  const { t, i18n } = useTranslation();
  const { id = '' } = useParams();

  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [surveyorInfo, setSurveyorInfo] = useState<Record<string, string>>({});
  const [page, setPage] = useState(0);
  const [invalidIds, setInvalidIds] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const signedIn = useAuthStore((s) => !!s.accessToken && !!s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const [loginMessage, setLoginMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getPublicSurvey(id)
      .then((survey) => {
        if (cancelled) return;
        setState({ kind: 'ready', survey, fields: survey.fields.map(fromFieldDto) });
        setStartedAt(Date.now());
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const reason =
          error instanceof ApiError && error.status === 404
            ? 'notFound'
            : error instanceof ApiError && error.status === 403
              ? 'closed'
              : 'failed';
        setState({ kind: 'error', reason });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const survey = state.kind === 'ready' ? state.survey : null;
  // LYG APP: respondents must sign in with their system account first.
  const needsLogin = survey?.whoFillOut === 'lygApp' && !signedIn;
  const showTimer = !!survey?.displayElapsedTime && !submitted && !needsLogin;

  // Tick once a second for the elapsed-time display.
  useEffect(() => {
    if (!showTimer) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [showTimer]);

  if (state.kind === 'loading') {
    return (
      <Shell>
        <div className="h-64 animate-pulse rounded-2xl bg-muted" />
      </Shell>
    );
  }

  if (state.kind === 'error') {
    return (
      <Shell>
        <StatusScreen
          icon={LockKeyhole}
          title={t(`fill.error.${state.reason}`)}
          description={state.reason === 'closed' ? t('fill.error.closedDesc') : undefined}
        />
      </Shell>
    );
  }

  const { fields } = state;
  const infoFields =
    state.survey.whoFillOut === 'lyGroup'
      ? SURVEYOR_INFO_FIELDS.filter((f) => (state.survey.surveyorInfoFields ?? []).includes(f.key))
      : [];
  const isCard = state.survey.layout === 'card';
  const screens = isCard ? cardScreens(fields, infoFields.length > 0) : classicScreens(fields);
  const screen = screens[Math.min(page, screens.length - 1)];
  const pageFields = screen.fields;
  const isLastPage = page >= screens.length - 1;
  // Question numbers run across pages; display-only fields are not numbered.
  const numbers = new Map<string, number>();
  fields
    .filter((f) => f.type !== 'pageBreak' && !DISPLAY_ONLY_TYPES.has(f.type))
    .forEach((f, i) => numbers.set(f.id, i + 1));

  function setAnswer(fieldId: string, value: AnswerValue | ((prev: AnswerValue) => AnswerValue)) {
    setAnswers((prev) => ({
      ...prev,
      [fieldId]: typeof value === 'function' ? value(prev[fieldId]) : value,
    }));
    setInvalidIds((prev) => {
      if (!prev.has(fieldId)) return prev;
      const next = new Set(prev);
      next.delete(fieldId);
      return next;
    });
  }

  /** Marks missing required inputs on the current page; true when all good. */
  function validatePage() {
    const missing = new Set<string>();
    if (screen.showInfo) {
      for (const f of infoFields) if (!surveyorInfo[f.key]?.trim()) missing.add(`info-${f.key}`);
    }
    for (const f of pageFields) {
      if (f.required && !DISPLAY_ONLY_TYPES.has(f.type) && !isAnswered(f, answers[f.id])) missing.add(f.id);
    }
    setInvalidIds(missing);
    if (missing.size > 0) {
      const first = [...missing][0];
      document.getElementById(first.startsWith('info-') ? first : `field-${first}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return false;
    }
    return true;
  }

  function goTo(nextPage: number) {
    setInvalidIds(new Set());
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Counts in-flight uploads so the form can't be submitted before they land.
  async function handleUpload(fieldId: string, file: File) {
    setUploadingCount((n) => n + 1);
    try {
      return await uploadSurveyFile(id, fieldId, file);
    } finally {
      setUploadingCount((n) => n - 1);
    }
  }

  async function handleSubmit() {
    if (uploadingCount > 0) return;
    if (!validatePage()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitSurveyResponse(id, {
        surveyorInfo: infoFields.length > 0 ? surveyorInfo : undefined,
        elapsedSeconds: secondsSince(startedAt),
        answers: fields
          .filter((f) => !DISPLAY_ONLY_TYPES.has(f.type) && isAnswered(f, answers[f.id]))
          .map((f) => ({ fieldId: f.id, value: answers[f.id] })),
      });
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401 && state.kind === 'ready' && state.survey.whoFillOut === 'lygApp') {
        // Session ran out: sign in again; the answers stay on the page.
        clearAuth();
        setLoginMessage(t('fill.login.expired'));
      } else {
        setSubmitError(error instanceof Error ? error.message : t('fill.submitFailed'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  function resetForAnother() {
    setAnswers({});
    setSurveyorInfo({});
    setPage(0);
    setInvalidIds(new Set());
    setSubmitted(false);
    setStartedAt(Date.now());
    setNow(Date.now());
  }

  if (submitted) {
    return (
      <Shell>
        <StatusScreen
          icon={CircleCheck}
          title={t('fill.thankYou')}
          description={t('fill.thankYouDesc')}
          action={
            <Button variant="outline" onClick={resetForAnother} className="mt-2">
              {t('fill.submitAnother')}
            </Button>
          }
        />
      </Shell>
    );
  }

  const endDate = state.survey.showEndTime && state.survey.endDate ? new Date(state.survey.endDate) : null;
  const hasBackground = !!backgroundStyle(state.survey.backgroundImageUrl);
  // Cards sit on the background; "transparent" lets it show through them.
  const surface = state.survey.transparent ? 'bg-background/70 backdrop-blur-sm' : 'bg-background';

  return (
    <Shell backgroundImageUrl={state.survey.backgroundImageUrl}>
      <div className="flex flex-col gap-4">
        <div className={cn('rounded-2xl border p-5 shadow-sm', surface)}>
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-sky-500 to-blue-600 text-white">
              <ClipboardList className="size-5" />
            </span>
            <h1 className="flex-1 text-xl font-bold tracking-tight">{state.survey.title}</h1>
          </div>
          {(endDate || showTimer || (!isCard && screens.length > 1)) && (
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
              {endDate && (
                <span className="flex items-center gap-1.5">
                  <CalendarClock className="size-3.5" />
                  {t('fill.endsAt', {
                    date: endDate.toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }),
                  })}
                </span>
              )}
              {showTimer && (
                <span className="flex items-center gap-1.5 tabular-nums">
                  <Timer className="size-3.5" />
                  {t('fill.elapsed', { time: formatElapsed(Math.max(0, Math.floor((now - startedAt) / 1000))) })}
                </span>
              )}
              {!isCard && screens.length > 1 && (
                <span>{t('fill.pageOf', { page: page + 1, total: screens.length })}</span>
              )}
            </div>
          )}
          {isCard && screens.length > 1 && (
            <div className="mt-4">
              <div className="mb-1.5 flex justify-between text-xs text-muted-foreground tabular-nums">
                <span>{t('fill.stepOf', { step: page + 1, total: screens.length })}</span>
                <span>{Math.round(((page + 1) / screens.length) * 100)}%</span>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuemin={1}
                aria-valuemax={screens.length}
                aria-valuenow={page + 1}
              >
                <div
                  className="h-full rounded-full bg-blue-600 transition-[width] duration-300"
                  style={{ width: `${((page + 1) / screens.length) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {needsLogin ? (
          <RespondentLogin
            surface={surface}
            message={loginMessage}
            onSignedIn={() => {
              setLoginMessage(null);
              // A fresh start (not a re-login after expiry): time from now.
              if (Object.keys(answers).length === 0) {
                setStartedAt(Date.now());
                setNow(Date.now());
              }
            }}
          />
        ) : (
        <>
        {state.survey.whoFillOut === 'lygApp' && <RespondentBar surface={surface} />}

        {/* Card layout: each screen slides in as one card-sized step. */}
        <div
          key={isCard ? page : undefined}
          className={cn(
            'flex flex-col gap-4',
            isCard && 'min-h-[40vh] animate-in fade-in-0 slide-in-from-right-4 duration-300',
          )}
        >
        {screen.showInfo && infoFields.length > 0 && (
          <div className={cn('rounded-xl border p-4', surface)}>
            <p className="mb-3 text-sm font-semibold">{t('surveyBuilder.publish.surveyorInfoTitle')}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {infoFields.map((f) => {
                const invalid = invalidIds.has(`info-${f.key}`);
                return (
                  <label key={f.key} id={`info-${f.key}`} className="flex flex-col gap-1.5">
                    <span className="text-sm">
                      {f.labels[0]} / {f.labels[1]}
                      <span className="ml-1 text-red-500">*</span>
                    </span>
                    <input
                      value={surveyorInfo[f.key] ?? ''}
                      onChange={(e) => {
                        setSurveyorInfo((prev) => ({ ...prev, [f.key]: e.target.value }));
                        setInvalidIds((prev) => {
                          const next = new Set(prev);
                          next.delete(`info-${f.key}`);
                          return next;
                        });
                      }}
                      className={cn(
                        'h-10 rounded-lg border bg-background px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20',
                        invalid && 'border-red-400',
                      )}
                    />
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {pageFields.map((field) => (
          <FieldInput
            key={field.id}
            field={field}
            number={numbers.get(field.id)}
            value={answers[field.id]}
            onChange={(value) => setAnswer(field.id, value)}
            onUpload={(file) => handleUpload(field.id, file)}
            invalid={invalidIds.has(field.id)}
            surface={surface}
            framed={hasBackground || isCard}
          />
        ))}
        </div>

        {submitError && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{submitError}</p>
        )}

        <div className="flex items-center justify-between gap-3 pb-8">
          {page > 0 ? (
            <Button variant="outline" onClick={() => goTo(page - 1)}>
              ← {t('fill.back')}
            </Button>
          ) : (
            <span />
          )}
          {isLastPage ? (
            <Button
              onClick={handleSubmit}
              disabled={submitting || uploadingCount > 0}
              className="min-w-28 bg-blue-600 text-white hover:bg-blue-700"
            >
              {submitting
                ? t('fill.submitting')
                : uploadingCount > 0
                  ? t('fill.upload.waiting')
                  : t('fill.submit')}
            </Button>
          ) : (
            <Button onClick={() => validatePage() && goTo(page + 1)}>{t('fill.next')} →</Button>
          )}
        </div>
        </>
        )}
      </div>
    </Shell>
  );
}

function Shell({ children, backgroundImageUrl }: { children: React.ReactNode; backgroundImageUrl?: string | null }) {
  return (
    <div
      className="min-h-svh bg-blue-50 bg-fixed dark:bg-background"
      style={backgroundStyle(backgroundImageUrl)}
    >
      {/* wrap-anywhere: long text without spaces still wraps instead of overflowing. */}
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-6 wrap-anywhere">
        <div className="flex justify-end">
          <LanguageSwitcher className="border-border bg-background text-foreground hover:bg-muted" />
        </div>
        {children}
      </div>
    </div>
  );
}
