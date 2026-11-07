import {
  Archive,
  BarChart3,
  Copy,
  Eye,
  ListFilter,
  Lock,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
  Unlock,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { SurveyField } from '@/types/survey';
import { SurveyPreviewDialog } from './SurveyPreviewDialog';

export type ListPageAction = 'results' | 'archive' | 'edit' | 'clone' | 'clear' | 'preview' | 'private';

const ACTION_CONFIG: Record<ListPageAction, { icon: LucideIcon; labelKey: string; destructive?: boolean }> = {
  results: { icon: BarChart3, labelKey: 'common.results' },
  archive: { icon: Archive, labelKey: 'common.archive' },
  edit: { icon: Pencil, labelKey: 'common.edit' },
  clone: { icon: Copy, labelKey: 'common.clone' },
  clear: { icon: Trash2, labelKey: 'common.clear', destructive: true },
  preview: { icon: Eye, labelKey: 'common.preview' },
  private: { icon: Lock, labelKey: 'common.private' },
};

export interface ListPageBadge {
  label: string;
  dot: string;
  text: string;
  bg: string;
}

export interface ListPageItem {
  id: string;
  title: string;
  meta: string;
  muted?: boolean;
  badge?: ListPageBadge;
  fields?: SurveyField[];
  // Only relevant when the 'private' action is used — toggles that action's
  // label/icon between "Set private" and "Set public".
  private?: boolean;
}

export interface ListPageFilterOption {
  value: string;
  label: string;
}

interface ListPageProps {
  icon: LucideIcon;
  title: string;
  countLabel: string;
  items: ListPageItem[];
  createLabel?: string;
  filterLabel?: string;
  // When given, the filter button opens a single-choice menu of these options.
  // The first option is treated as "no filter" (no active-dot on the button).
  filterOptions?: ListPageFilterOption[];
  filterValue?: string;
  onFilterChange?: (value: string) => void;
  loading?: boolean;
  emptyLabel?: string;
  moreLabel?: string;
  actions?: ListPageAction[];
  onCreate?: () => void;
  onClear?: (id: string) => void;
  onClone?: (id: string) => void;
  onEdit?: (id: string) => void;
  onArchive?: (id: string) => void;
  onTogglePrivate?: (id: string) => void;
  onResults?: (id: string) => void;
  onItemClick?: (id: string) => void;
}

export function ListPage({
  icon: Icon,
  title,
  countLabel,
  items,
  createLabel,
  filterLabel,
  filterOptions,
  filterValue,
  onFilterChange,
  loading = false,
  emptyLabel,
  moreLabel,
  actions = [],
  onCreate,
  onClear,
  onClone,
  onEdit,
  onArchive,
  onTogglePrivate,
  onResults,
  onItemClick,
}: ListPageProps) {
  const { t } = useTranslation();
  const [clearTargetId, setClearTargetId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<ListPageItem | null>(null);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold tracking-tight">{title}</h2>
          <span className="text-sm text-muted-foreground">{countLabel}</span>
        </div>
        {(filterLabel || createLabel) && (
          <div className="flex items-center gap-2">
            {filterLabel &&
              (() => {
                const filterButton = (
                  <Button
                    variant="outline"
                    className="relative size-11 rounded-full border-muted-foreground/20 shadow-sm transition-all hover:border-muted-foreground/40 hover:bg-muted [&_svg]:size-4"
                    aria-label={filterLabel}
                  >
                    <ListFilter />
                    {filterOptions && filterValue !== filterOptions[0]?.value && (
                      <span className="absolute top-2 right-2 size-2 rounded-full bg-blue-600" />
                    )}
                  </Button>
                );
                if (!filterOptions) return filterButton;
                return (
                  <DropdownMenu>
                    <DropdownMenuTrigger render={filterButton} />
                    <DropdownMenuContent align="end" className="w-44 p-1.5">
                      <DropdownMenuRadioGroup
                        value={filterValue}
                        onValueChange={(value) => onFilterChange?.(value as string)}
                      >
                        {filterOptions.map((option) => (
                          <DropdownMenuRadioItem key={option.value} value={option.value} className="rounded-lg py-2">
                            {option.label}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                );
              })()}
            {createLabel && (
              <Button
                onClick={onCreate}
                className="h-11 rounded-full bg-blue-600 px-5 text-base font-bold text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/30 active:scale-[0.98] [&_svg]:size-5"
              >
                <Plus />
                {createLabel}
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-col gap-2">
          {loading &&
            items.length === 0 &&
            Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl border p-4">
                <div className="size-10 shrink-0 animate-pulse rounded-xl bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-1/3 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-1/4 animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          {!loading && items.length === 0 && emptyLabel && (
            <p className="py-16 text-center text-sm text-muted-foreground">{emptyLabel}</p>
          )}
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 rounded-xl border bg-background p-4 transition-colors hover:bg-muted/40"
            >
              <div
                className={cn('flex min-w-0 flex-1 items-center gap-3', onItemClick && 'cursor-pointer')}
                onClick={onItemClick ? () => onItemClick(item.id) : undefined}
              >
                <span
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-600/20 ring-1 ring-sky-600/10',
                    item.muted && 'opacity-50',
                  )}
                >
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <p
                          className={cn(
                            'truncate text-sm font-semibold',
                            item.muted && 'text-muted-foreground line-through',
                          )}
                        >
                          {item.title}
                        </p>
                      }
                    />
                    <TooltipContent side="top" align="start">
                      {item.title}
                    </TooltipContent>
                  </Tooltip>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{item.meta}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {item.badge && (
                  <span
                    className={cn(
                      'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
                      item.badge.bg,
                      item.badge.text,
                    )}
                  >
                    <span className={cn('size-1.5 rounded-full', item.badge.dot)} />
                    {item.badge.label}
                  </span>
                )}
                {moreLabel && actions.length > 0 && (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button variant="ghost" size="icon" aria-label={moreLabel}>
                          <MoreHorizontal className="size-4" />
                        </Button>
                      }
                    />
                    <DropdownMenuContent align="end" className="w-40 p-1.5">
                      {actions.map((action) => {
                        const config = ACTION_CONFIG[action];
                        const isUnprivate = action === 'private' && item.private;
                        const ActionIcon = isUnprivate ? Unlock : config.icon;
                        const label = isUnprivate ? t('common.setPublic') : t(config.labelKey);
                        const handlers: Partial<Record<ListPageAction, () => void>> = {
                          clear: () => setClearTargetId(item.id),
                          clone: () => onClone?.(item.id),
                          edit: () => onEdit?.(item.id),
                          archive: () => onArchive?.(item.id),
                          preview: () => setPreviewItem(item),
                          private: () => onTogglePrivate?.(item.id),
                          results: () => onResults?.(item.id),
                        };
                        return (
                          <DropdownMenuItem
                            key={action}
                            variant={config.destructive ? 'destructive' : 'default'}
                            className="rounded-lg py-2"
                            onClick={handlers[action]}
                          >
                            <ActionIcon />
                            {label}
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <AlertDialog open={clearTargetId !== null} onOpenChange={(open) => !open && setClearTargetId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div>
              <AlertDialogTitle>{t('common.deleteFormTitle')}</AlertDialogTitle>
              <AlertDialogDescription>{t('common.deleteFormConfirm')}</AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">{t('common.no')}</Button>} />
            <AlertDialogClose
              render={
                <Button
                  variant="destructive"
                  onClick={() => {
                    if (clearTargetId) onClear?.(clearTargetId);
                  }}
                >
                  {t('common.yes')}
                </Button>
              }
            />
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SurveyPreviewDialog
        open={previewItem !== null}
        onOpenChange={(open) => !open && setPreviewItem(null)}
        formName={previewItem?.title}
        fields={previewItem?.fields ?? []}
      />
    </div>
  );
}
