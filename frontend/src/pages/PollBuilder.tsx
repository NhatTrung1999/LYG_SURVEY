import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { PollCanvas } from '@/components/poll-builder/PollCanvas';
import { PollPropertiesPanel } from '@/components/poll-builder/PollPropertiesPanel';
import { PollPublishTab } from '@/components/poll-builder/PollPublishTab';
import { PollSidebar } from '@/components/poll-builder/PollSidebar';
import { SlidingToggle } from '@/components/ui/sliding-toggle';
import { createPollQuestion, type PollQuestion, type PollQuestionType } from '@/types/poll';

type BuilderTab = 'build' | 'publish';

export default function PollBuilder() {
  const { t } = useTranslation();
  const location = useLocation();
  const prefillFormName = (location.state as { formName?: string } | null)?.formName ?? '';
  const [tab, setTab] = useState<BuilderTab>('build');
  const [formName, setFormName] = useState(prefillFormName);
  const [questions, setQuestions] = useState<PollQuestion[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  function handleAdd(type: PollQuestionType) {
    const question = createPollQuestion(type);
    setQuestions((prev) => [...prev, question]);
    setSelectedId(question.id);
  }

  function handleUpdate(patch: Partial<PollQuestion>) {
    if (!selectedId) return;
    setQuestions((prev) => prev.map((q) => (q.id === selectedId ? { ...q, ...patch } : q)));
  }

  function handleRemove(id: string) {
    setQuestions((prev) => {
      const next = prev.filter((q) => q.id !== id);
      if (selectedId === id) {
        setSelectedId(next.length > 0 ? next[0].id : null);
      }
      return next;
    });
  }

  const selectedQuestion = questions.find((q) => q.id === selectedId) ?? null;

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-center border-b py-3">
        <SlidingToggle
          value={tab}
          onChange={setTab}
          thumbClassName="bg-muted shadow-none"
          activeClassName="text-foreground"
          className="border bg-background"
          options={[
            { value: 'build', label: t('surveyBuilder.tabs.build') },
            { value: 'publish', label: t('surveyBuilder.tabs.publish') },
          ]}
        />
      </div>

      <div className="flex min-h-0 flex-1">
        <PollSidebar
          questions={questions}
          selectedId={selectedId}
          onAdd={handleAdd}
          onSelect={setSelectedId}
          onRemove={handleRemove}
        />
        <div className="flex flex-1 flex-col p-4">
          {tab === 'build' ? <PollCanvas question={selectedQuestion} onUpdate={handleUpdate} /> : <PollPublishTab />}
        </div>
        <PollPropertiesPanel
          formName={formName}
          onChangeFormName={setFormName}
          question={selectedQuestion}
          onUpdateQuestion={handleUpdate}
        />
      </div>
    </div>
  );
}
