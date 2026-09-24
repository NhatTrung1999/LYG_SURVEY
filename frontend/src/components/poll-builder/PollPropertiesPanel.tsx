import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import type { PollQuestion } from '@/types/poll';

interface PollPropertiesPanelProps {
  formName: string;
  onChangeFormName: (value: string) => void;
  question: PollQuestion | null;
  onUpdateQuestion: (patch: Partial<PollQuestion>) => void;
}

export function PollPropertiesPanel({
  formName,
  onChangeFormName,
  question,
  onUpdateQuestion,
}: PollPropertiesPanelProps) {
  const { t } = useTranslation();

  return (
    <div className="flex h-full w-72 shrink-0 flex-col overflow-y-auto border-l bg-background">
      <div className="border-b px-4 py-3">
        <Input
          value={formName}
          onChange={(e) => onChangeFormName(e.target.value)}
          placeholder={t('pollBuilder.enterFormName')}
          className="h-8 border-0 px-0 text-sm font-bold shadow-none focus-visible:ring-0"
        />
      </div>

      {question && (
        <div className="p-4">
          <label className="mb-1 block text-sm font-semibold">{t('surveyBuilder.properties.enterTitle')}</label>
          <Input
            value={question.label}
            onChange={(e) => onUpdateQuestion({ label: e.target.value })}
            placeholder={t('surveyBuilder.properties.enterTitle')}
            className="mb-4"
          />

          <label className="mb-1 block text-sm font-semibold">{t('surveyBuilder.properties.listOfQuestions')}</label>
          <textarea
            value={question.options.join('\n')}
            onChange={(e) => onUpdateQuestion({ options: e.target.value.split('\n') })}
            rows={6}
            className="mb-4 w-full rounded-md border px-3 py-1.5 text-sm"
          />

          <button
            type="button"
            onClick={() => onUpdateQuestion({ label: '', options: ['', ''] })}
            className="w-full rounded-lg bg-red-500 py-2 text-sm font-semibold text-white hover:bg-red-600"
          >
            {t('surveyBuilder.properties.clear')}
          </button>
        </div>
      )}
    </div>
  );
}
