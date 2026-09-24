import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { BackgroundPanel } from '@/components/survey-builder/BackgroundPanel';
import { BuildCanvas, CANVAS_DROPPABLE_ID } from '@/components/survey-builder/BuildCanvas';
import { ComponentsPanel } from '@/components/survey-builder/ComponentsPanel';
import { PreviewTab } from '@/components/survey-builder/PreviewTab';
import { PropertiesPanel } from '@/components/survey-builder/PropertiesPanel';
import { PublishTab } from '@/components/survey-builder/PublishTab';
import { Input } from '@/components/ui/input';
import { SlidingToggle } from '@/components/ui/sliding-toggle';
import { SURVEY_FIELD_CONFIG } from '@/config/surveyFields';
import { useSurveysStore } from '@/stores/surveys.store';
import {
  createDefaultHeadingProps,
  createDefaultParagraphProps,
  createDefaultProps,
  createDefaultTitleStyle,
  type SurveyField,
  type SurveyFieldType,
} from '@/types/survey';

type BuilderTab = 'build' | 'preview' | 'publish';

interface ActiveDrag {
  type: SurveyFieldType;
}

const TITLE_STYLE_TYPES: SurveyFieldType[] = ['shortText', 'longText'];
const SUBTITLE_TYPES: SurveyFieldType[] = ['shortText', 'longText', 'inputDate'];

function createField(type: SurveyFieldType, label = ''): SurveyField {
  return {
    id: crypto.randomUUID(),
    type,
    label,
    ...(SUBTITLE_TYPES.includes(type) ? { subtitle: '' } : {}),
    ...(TITLE_STYLE_TYPES.includes(type) ? { titleStyle: createDefaultTitleStyle() } : {}),
    ...(type === 'heading' ? { heading: createDefaultHeadingProps() } : {}),
    ...(type === 'paragraph' ? { paragraph: createDefaultParagraphProps() } : {}),
    props: createDefaultProps(type),
  };
}

export default function SurveyBuilder() {
  const { t } = useTranslation();
  const location = useLocation();
  const navState = location.state as { formName?: string; surveyId?: string } | null;
  const surveyId = navState?.surveyId;
  const setStoreSurveys = useSurveysStore((state) => state.setSurveys);

  const [tab, setTab] = useState<BuilderTab>('build');
  const [formName, setFormName] = useState(() => {
    const existing = surveyId ? useSurveysStore.getState().surveys.find((s) => s.id === surveyId) : undefined;
    return existing?.title ?? navState?.formName ?? '';
  });
  const [fields, setFields] = useState<SurveyField[]>(() => {
    const existing = surveyId ? useSurveysStore.getState().surveys.find((s) => s.id === surveyId) : undefined;
    return existing?.fields ?? [];
  });
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Keep the shared survey list in sync so Edit re-opens with the same content.
  useEffect(() => {
    if (!surveyId) return;
    setStoreSurveys((prev) =>
      prev.map((survey) =>
        survey.id === surveyId
          ? { ...survey, title: formName || t('surveyBuilder.newForm'), fields, updatedAt: t('common.justNow') }
          : survey,
      ),
    );
  }, [surveyId, formName, fields, setStoreSurveys, t]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleAdd(type: SurveyFieldType) {
    const field = createField(type);
    setFields((prev) => [...prev, field]);
    setSelectedId(field.id);
  }

  function handleUpdateField(id: string, patch: Partial<SurveyField>) {
    setFields((prev) => prev.map((field) => (field.id === id ? { ...field, ...patch } : field)));
  }

  function handleRemove(id: string) {
    setFields((prev) => prev.filter((field) => field.id !== id));
    setSelectedId((current) => (current === id ? null : current));
  }

  function handleDragStart(event: DragStartEvent) {
    const data = event.active.data.current as { source?: string; type?: SurveyFieldType } | undefined;
    if (data?.source === 'palette' && data.type) {
      setActiveDrag({ type: data.type });
      return;
    }
    const field = fields.find((f) => f.id === event.active.id);
    if (field) setActiveDrag({ type: field.type });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveDrag(null);
    if (!over) return;

    const activeData = active.data.current as { source?: string; type?: SurveyFieldType } | undefined;

    if (activeData?.source === 'palette' && activeData.type) {
      const newField = createField(activeData.type);
      setFields((prev) => {
        if (over.id === CANVAS_DROPPABLE_ID) return [...prev, newField];
        const overIndex = prev.findIndex((f) => f.id === over.id);
        if (overIndex === -1) return [...prev, newField];
        const next = [...prev];
        next.splice(overIndex, 0, newField);
        return next;
      });
      setSelectedId(newField.id);
      return;
    }

    if (active.id === over.id) return;
    setFields((prev) => {
      const oldIndex = prev.findIndex((f) => f.id === active.id);
      const newIndex =
        over.id === CANVAS_DROPPABLE_ID ? prev.length - 1 : prev.findIndex((f) => f.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
  }

  const selectedField = fields.find((f) => f.id === selectedId) ?? null;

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
            { value: 'preview', label: t('surveyBuilder.tabs.preview') },
            { value: 'publish', label: t('surveyBuilder.tabs.publish') },
          ]}
        />
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex min-h-0 flex-1">
          <ComponentsPanel onAdd={handleAdd} />
          <div className="flex flex-1 flex-col p-4">
            {tab === 'build' && (
              <BuildCanvas
                fields={fields}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onDeselect={() => setSelectedId(null)}
                onUpdateField={handleUpdateField}
                onRemove={handleRemove}
              />
            )}
            {tab === 'preview' && <PreviewTab />}
            {tab === 'publish' && <PublishTab />}
          </div>
          <div className="flex h-full w-72 shrink-0 flex-col border-l bg-background">
            <div className="border-b px-4 py-3">
              <Input
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder={t('surveyBuilder.enterFormName')}
                className="h-8 border-0 px-0 text-sm font-bold shadow-none focus-visible:ring-0"
              />
            </div>
            {selectedField ? (
              <PropertiesPanel
                field={selectedField}
                onChange={(next) => handleUpdateField(next.id, next)}
                onClose={() => setSelectedId(null)}
              />
            ) : (
              <BackgroundPanel />
            )}
          </div>
        </div>
        <DragOverlay>
          {activeDrag && (
            <div className="flex items-center gap-2 rounded-lg border bg-background px-4 py-2.5 text-sm font-medium shadow-lg">
              {(() => {
                const Icon = SURVEY_FIELD_CONFIG[activeDrag.type].icon;
                return <Icon className="size-4 text-muted-foreground" />;
              })()}
              {t(SURVEY_FIELD_CONFIG[activeDrag.type].labelKey)}
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
