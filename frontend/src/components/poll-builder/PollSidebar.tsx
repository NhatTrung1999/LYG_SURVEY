import { ArrowLeft, CircleDot, SquareCheck, TriangleAlert, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { PollQuestion, PollQuestionType } from '@/types/poll';

interface PollSidebarProps {
  questions: PollQuestion[];
  selectedId: string | null;
  onAdd: (type: PollQuestionType) => void;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
}

const QUESTION_TYPES: { type: PollQuestionType; icon: typeof CircleDot; labelKey: string }[] = [
  { type: 'singleChoice', icon: CircleDot, labelKey: 'surveyBuilder.palette.singleChoice' },
  { type: 'multipleChoice', icon: SquareCheck, labelKey: 'surveyBuilder.palette.multipleChoice' },
];

function QuestionRow({
  question,
  index,
  selected,
  onSelect,
  onRemove,
}: {
  question: PollQuestion;
  index: number;
  selected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const typeConfig = QUESTION_TYPES.find((q) => q.type === question.type)!;
  const name = question.label || t('pollBuilder.untitled');

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => e.key === 'Enter' && onSelect()}
      className={cn(
        'group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors',
        selected ? 'bg-blue-600 text-white' : 'hover:bg-muted',
      )}
    >
      <span
        className={cn(
          'flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-bold',
          selected ? 'bg-white/20' : 'bg-muted',
        )}
      >
        {index + 1}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{name}</span>
        <span className={cn('block truncate text-xs', selected ? 'text-white/70' : 'text-muted-foreground')}>
          {t(typeConfig.labelKey)}
        </span>
      </span>

      <AlertDialog>
        <AlertDialogTrigger
          render={
            <button
              type="button"
              aria-label={t('pollBuilder.removeQuestion')}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                'shrink-0 rounded p-1 opacity-0 group-hover:opacity-100',
                selected ? 'text-white hover:bg-white/20' : 'text-muted-foreground hover:bg-muted',
              )}
            >
              <Trash2 className="size-3.5" />
            </button>
          }
        />
        <AlertDialogContent onClick={(e) => e.stopPropagation()}>
          <AlertDialogHeader>
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div>
              <AlertDialogTitle>{t('pollBuilder.deleteQuestionTitle')}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('pollBuilder.deleteQuestionConfirm', { name })}
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">{t('pollBuilder.cancel')}</Button>} />
            <AlertDialogClose render={<Button variant="destructive" onClick={onRemove}>{t('surveyBuilder.properties.clear')}</Button>} />
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function PollSidebar({ questions, selectedId, onAdd, onSelect, onRemove }: PollSidebarProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="flex h-full w-64 shrink-0 flex-col overflow-y-auto border-r bg-background">
      <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-bold tracking-tight">
        <button
          type="button"
          onClick={() => navigate('/online-poll')}
          aria-label={t('surveyBuilder.back')}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
        </button>
        {t('surveyBuilder.componentsTitle')}
      </div>

      <div className="flex flex-col border-b">
        {QUESTION_TYPES.map(({ type, icon: Icon, labelKey }) => (
          <button
            key={type}
            type="button"
            onClick={() => onAdd(type)}
            className="flex items-center gap-3 border-b px-4 py-2.5 text-left text-sm font-medium transition-colors last:border-b-0 hover:bg-muted"
          >
            <Icon className="size-4 shrink-0 text-muted-foreground" />
            {t(labelKey)}
          </button>
        ))}
      </div>

      <div className="bg-muted px-4 py-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {t('pollBuilder.questions')}
      </div>
      <div className="flex flex-col gap-1 p-2">
        {questions.map((question, index) => (
          <QuestionRow
            key={question.id}
            question={question}
            index={index}
            selected={selectedId === question.id}
            onSelect={() => onSelect(question.id)}
            onRemove={() => onRemove(question.id)}
          />
        ))}
      </div>
    </div>
  );
}
