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
import { Copy, Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { BackgroundPanel } from '@/components/survey-builder/BackgroundPanel';
import { BuildCanvas, CANVAS_DROPPABLE_ID } from '@/components/survey-builder/BuildCanvas';
import { ComponentsPanel } from '@/components/survey-builder/ComponentsPanel';
import { PreviewTab } from '@/components/survey-builder/PreviewTab';
import { PropertiesPanel } from '@/components/survey-builder/PropertiesPanel';
import { PublishTab } from '@/components/survey-builder/PublishTab';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SlidingToggle } from '@/components/ui/sliding-toggle';
import { toast } from '@/components/ui/toast';
import { SURVEY_FIELD_CONFIG } from '@/config/surveyFields';
import { createId } from '@/lib/utils';
import { ApiError } from '@/services/api';
import {
  cloneSurvey,
  createSurvey,
  fromFieldDto,
  toPublishSettings,
  updateLiveSettings,
  updateSurvey,
  updateSurveyStatus,
  type SurveyResponseDto,
} from '@/services/survey.service';
import { baseTitle } from '@/lib/copyTitle';
import { isContentLocked, toSurveyRow, useSurveysStore } from '@/stores/surveys.store';
import {
  createDefaultHeadingProps,
  createDefaultParagraphProps,
  createDefaultProps,
  createDefaultPublishSettings,
  createDefaultTitleStyle,
  type PublishSettings,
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
    id: createId(),
    type,
    label,
    ...(SUBTITLE_TYPES.includes(type) ? { subtitle: '' } : {}),
    ...(TITLE_STYLE_TYPES.includes(type) ? { titleStyle: createDefaultTitleStyle() } : {}),
    ...(type === 'heading' ? { heading: createDefaultHeadingProps() } : {}),
    ...(type === 'paragraph' ? { paragraph: createDefaultParagraphProps() } : {}),
    props: createDefaultProps(type),
  };
}

function snapshotOf(title: string, fields: SurveyField[], settings: PublishSettings) {
  return JSON.stringify({ title, fields, settings });
}

export default function SurveyBuilder() {
  const { t } = useTranslation();
  const location = useLocation();
  const navState = location.state as { formName?: string; surveyId?: string } | null;
  const surveyId = navState?.surveyId;
  const setStoreSurveys = useSurveysStore((state) => state.setSurveys);
  const fetchSurveys = useSurveysStore((state) => state.fetchSurveys);

  const [tab, setTab] = useState<BuilderTab>('build');
  const [initialRow] = useState(() =>
    surveyId ? useSurveysStore.getState().surveys.find((s) => s.id === surveyId) : undefined,
  );
  const [formName, setFormName] = useState(() => initialRow?.title ?? navState?.formName ?? '');
  const [fields, setFields] = useState<SurveyField[]>(() => initialRow?.fields ?? []);
  const [settings, setSettings] = useState<PublishSettings>(
    () => initialRow?.settings ?? createDefaultPublishSettings(),
  );
  // What is in the database right now (null = never saved). Compared with the
  // current form to know whether there are unsaved changes.
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(() =>
    initialRow?.persisted
      ? snapshotOf(initialRow.title, initialRow.fields ?? [], initialRow.settings ?? createDefaultPublishSettings())
      : null,
  );
  const dirty = savedSnapshot !== snapshotOf(formName, fields, settings);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [cloning, setCloning] = useState(false);

  // Ask before closing / reloading the tab while there are unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  /** Saves to the database; resolves to the saved survey, or null on failure (already toasted). */
  async function handleSave(): Promise<SurveyResponseDto | null> {
    setSaving(true);
    try {
      const payload = {
        title: formName || t('surveyBuilder.newForm'),
        fields,
        ...settings,
      };
      const persisted = useSurveysStore.getState().surveys.find((s) => s.id === surveyId)?.persisted;
      const saved =
        surveyId && persisted
          ? locked
            ? // Locked: only these may change, the backend rejects a full update.
              await updateLiveSettings(surveyId, {
                visibility: settings.visibility,
                showEndTime: settings.showEndTime,
                endDate: settings.endDate,
              })
            : await updateSurvey(surveyId, payload)
          : await createSurvey(payload);

      // New fields now have real DB ids — adopt them so the next save updates
      // those rows instead of creating them again. Order is unchanged, so the
      // selection can follow by index.
      const savedFields = saved.fields.map(fromFieldDto);
      const selectedIndex = fields.findIndex((f) => f.id === selectedId);
      const savedSettings = toPublishSettings(saved);
      setFields(savedFields);
      setSettings(savedSettings);
      setSavedSnapshot(snapshotOf(formName, savedFields, savedSettings));
      setSelectedId(selectedIndex === -1 ? null : (savedFields[selectedIndex]?.id ?? null));

      // Replace the row in the store with the saved one (or add it on first
      // create), and point location.state at the real DB id so later saves
      // update it.
      const row = toSurveyRow(saved);
      setStoreSurveys((prev) =>
        prev.some((survey) => survey.id === surveyId)
          ? prev.map((survey) => (survey.id === surveyId ? row : survey))
          : [row, ...prev],
      );
      navigate(location.pathname, {
        replace: true,
        state: { surveyId: saved.id, formName },
      });
      toast.add({ title: t('surveyBuilder.saveSuccess'), type: 'success' });
      return saved;
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        // Someone published it (or it got responses) since this page loaded —
        // reload the list so the builder switches to its locked state.
        toast.add({ title: t('surveyBuilder.locked.saveRejected'), type: 'error' });
        fetchSurveys().catch(() => {});
        return null;
      }
      toast.add({
        title: error instanceof Error ? error.message : t('surveyBuilder.saveFailed'),
        type: 'error',
      });
      return null;
    } finally {
      setSaving(false);
    }
  }

  /** Publish (open) or close the survey; saves pending changes first. */
  async function handleChangeStatus(status: 'open' | 'closed') {
    setChangingStatus(true);
    try {
      let id = storeRow?.persisted ? storeRow.id : null;
      if (dirty || !id) {
        const saved = await handleSave();
        if (!saved) return;
        id = saved.id;
      }
      const updated = await updateSurveyStatus(id, status);
      const row = toSurveyRow(updated);
      setStoreSurveys((prev) => prev.map((survey) => (survey.id === id ? row : survey)));
      toast.add({
        title: t(status === 'open' ? 'surveyBuilder.publish.published' : 'surveyBuilder.publish.closed'),
        type: 'success',
      });
    } catch (error) {
      toast.add({
        title: error instanceof Error ? error.message : t('home.actionFailed'),
        type: 'error',
      });
    } finally {
      setChangingStatus(false);
    }
  }

  // After a page reload the list is still being fetched when the builder
  // mounts, so the initial state above finds nothing. Fill the form once the
  // survey arrives — otherwise Save would treat it as new and create a copy.
  const storeRow = useSurveysStore((state) => (surveyId ? state.surveys.find((s) => s.id === surveyId) : undefined));
  const [hydrated, setHydrated] = useState(() => !surveyId || storeRow !== undefined);
  // "Adjusting state while rendering" (react.dev/learn/you-might-not-need-an-effect).
  if (!hydrated && storeRow) {
    setHydrated(true);
    setFormName(storeRow.title);
    setFields(storeRow.fields ?? []);
    const rowSettings = storeRow.settings ?? createDefaultPublishSettings();
    setSettings(rowSettings);
    if (storeRow.persisted) setSavedSnapshot(snapshotOf(storeRow.title, storeRow.fields ?? [], rowSettings));
  }

  // Open or already answered: the form content is read-only (the backend
  // enforces the same rule). The handlers below no-op as a second guard in
  // case a disabled control still fires.
  const locked = isContentLocked(storeRow);

  /** Copies the locked survey into a new editable draft and switches the builder to it. */
  async function handleCloneToEdit() {
    if (!storeRow) return;
    setCloning(true);
    try {
      // Editing a locked survey through a copy keeps its original name.
      const copy = await cloneSurvey(storeRow.id, baseTitle(storeRow.title));
      const row = toSurveyRow(copy);
      const rowSettings = row.settings ?? createDefaultPublishSettings();
      setStoreSurveys((prev) => [row, ...prev]);
      setFormName(row.title);
      setFields(row.fields ?? []);
      setSettings(rowSettings);
      setSavedSnapshot(snapshotOf(row.title, row.fields ?? [], rowSettings));
      setSelectedId(null);
      setTab('build');
      // replace: the builder only reads location.state on mount, so going Back
      // to the original's entry would show the copy's content under its id.
      navigate(location.pathname, { replace: true, state: { surveyId: copy.id, formName: row.title } });
      toast.add({ title: t('home.cloneSuccess'), type: 'success' });
    } catch (error) {
      toast.add({
        title: error instanceof Error ? error.message : t('home.actionFailed'),
        type: 'error',
      });
    } finally {
      setCloning(false);
    }
  }

  /** Publish-tab changes; once locked only the live settings are taken. */
  function handleSettingsChange(next: PublishSettings) {
    setSettings((prev) =>
      locked ? { ...prev, visibility: next.visibility, showEndTime: next.showEndTime, endDate: next.endDate } : next,
    );
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function handleAdd(type: SurveyFieldType) {
    if (locked) return;
    const field = createField(type);
    setFields((prev) => [...prev, field]);
    setSelectedId(field.id);
  }

  function handleUpdateField(id: string, patch: Partial<SurveyField>) {
    if (locked) return;
    setFields((prev) => prev.map((field) => (field.id === id ? { ...field, ...patch } : field)));
  }

  function handleRemove(id: string) {
    if (locked) return;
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
    if (!over || locked) return;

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
      const newIndex = over.id === CANVAS_DROPPABLE_ID ? prev.length - 1 : prev.findIndex((f) => f.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
  }

  const selectedField = fields.find((f) => f.id === selectedId) ?? null;

  return (
    <div className="flex h-full flex-col">
      <div className="relative flex shrink-0 items-center justify-center border-b py-3">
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
        <Button size="sm" className="absolute right-4" onClick={handleSave} disabled={saving || !hydrated || !dirty}>
          {saving ? t('surveyBuilder.saving') : dirty ? t('surveyBuilder.save') : t('surveyBuilder.saved')}
        </Button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex min-h-0 flex-1">
          <ComponentsPanel onAdd={handleAdd} disabled={tab !== 'build' || locked} />
          <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
            {locked && tab !== 'preview' && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                <Lock className="size-4 shrink-0" />
                <p className="flex-1 text-sm">
                  {storeRow?.status === 'open'
                    ? t('surveyBuilder.locked.open')
                    : t('surveyBuilder.locked.answered', { count: storeRow?.responses ?? 0 })}
                </p>
                <Button size="sm" variant="outline" onClick={handleCloneToEdit} disabled={cloning}>
                  <Copy />
                  {t('surveyBuilder.locked.cloneToEdit')}
                </Button>
              </div>
            )}
            {tab === 'build' && (
              <BuildCanvas
                fields={fields}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onDeselect={() => setSelectedId(null)}
                onUpdateField={handleUpdateField}
                onRemove={handleRemove}
                readOnly={locked}
              />
            )}
            {tab === 'preview' && (
              <PreviewTab
                title={formName}
                fields={fields}
                settings={settings}
                dirty={dirty}
                saving={saving}
                onSave={handleSave}
              />
            )}
            {tab === 'publish' && (
              <PublishTab
                title={formName}
                surveyId={storeRow?.persisted ? storeRow.id : null}
                status={storeRow?.status ?? 'draft'}
                settings={settings}
                onChange={handleSettingsChange}
                dirty={dirty}
                busy={saving || changingStatus || !hydrated}
                locked={locked}
                onPublish={() => handleChangeStatus('open')}
                onCloseSurvey={() => handleChangeStatus('closed')}
              />
            )}
          </div>
          {/* Field properties / form background only apply while building. */}
          {tab === 'build' && (
            // Locked: still shows the selected field's properties, read-only.
            <fieldset disabled={locked} className="flex h-full w-72 min-w-0 shrink-0 flex-col border-l bg-background">
              <div className="border-b px-4 py-3">
                <Input
                  value={formName}
                  onChange={(e) => !locked && setFormName(e.target.value)}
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
                <BackgroundPanel
                  value={{
                    backgroundImageUrl: settings.backgroundImageUrl,
                    transparent: settings.transparent,
                    layout: settings.layout,
                  }}
                  onChange={(patch) => !locked && setSettings((prev) => ({ ...prev, ...patch }))}
                />
              )}
            </fieldset>
          )}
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
