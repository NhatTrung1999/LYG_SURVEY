import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

// Report charts are single-series: one hue (--viz-1, validated for light and
// dark surfaces), no legend — each chart's title names what is plotted.
// Text always uses text tokens, never the bar color.

const nf = new Intl.NumberFormat('en-US');
const pct = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

/** A headline number: label · value · optional hint. */
export function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-background p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export interface ColumnDatum {
  key: string;
  /** Axis label under the column; empty to skip (dense timelines). */
  label: string;
  value: number;
  /** Tooltip text on hover. */
  tooltip: string;
}

/**
 * Vertical columns from one baseline (timeline, rating distribution).
 * Columns are capped at 24px; each slot's full height is the hover target.
 */
export function ColumnChart({ data, height = 160 }: { data: ColumnDatum[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const peak = data.reduce<ColumnDatum | null>((best, d) => (!best || d.value > best.value ? d : best), null);

  return (
    <div>
      <div className="relative flex items-end gap-0.5 border-b" style={{ height }}>
        {/* one recessive gridline at the max, labelled */}
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-border/70" />
        <span className="pointer-events-none absolute -top-2.5 left-0 bg-background pr-1 text-[11px] text-muted-foreground tabular-nums">
          {nf.format(max)}
        </span>
        {data.map((d) => (
          <Tooltip key={d.key}>
            <TooltipTrigger
              render={
                <div
                  className="group flex h-full min-w-0 flex-1 cursor-default items-end justify-center"
                  aria-label={d.tooltip}
                >
                  <div
                    className="w-full max-w-6 rounded-t-[4px] bg-viz-1 transition-opacity group-hover:opacity-80"
                    style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value > 0 ? 2 : 0 }}
                  />
                </div>
              }
            />
            <TooltipContent>{d.tooltip}</TooltipContent>
          </Tooltip>
        ))}
      </div>
      <div className="mt-1 flex gap-0.5">
        {data.map((d) => (
          <span key={d.key} className="min-w-0 flex-1 truncate text-center text-[11px] text-muted-foreground">
            {d.label}
          </span>
        ))}
      </div>
      {/* the one direct label: where the peak is */}
      {peak && peak.value > 0 && data.length > 1 && (
        <p className="mt-1 text-xs text-muted-foreground">↑ {peak.tooltip}</p>
      )}
    </div>
  );
}

/**
 * Horizontal bars for choice questions: label above, bar + "count · %" at the
 * tip. `total` is what the percentage is taken of (respondents who answered).
 */
export function BarList({
  items,
  total,
  formatTooltip,
}: {
  items: { label: string; count: number }[];
  total: number;
  formatTooltip: (label: string, count: number, percent: number) => string;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="flex flex-col gap-3">
      {items.map((item, i) => {
        const percent = pct(item.count, total);
        return (
          <Tooltip key={`${item.label}-${i}`}>
            <TooltipTrigger
              render={
                <div className="cursor-default" aria-label={formatTooltip(item.label, item.count, percent)}>
                  <p className="mb-1 truncate text-sm">{item.label || '—'}</p>
                  <div className="flex items-center gap-2">
                    <div className="h-3 min-w-0 flex-1">
                      <div
                        className="h-full rounded-r-[4px] bg-viz-1"
                        style={{ width: `${(item.count / max) * 100}%`, minWidth: item.count > 0 ? 2 : 0 }}
                      />
                    </div>
                    <span className="w-20 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                      {nf.format(item.count)} · {percent}%
                    </span>
                  </div>
                </div>
              }
            />
            <TooltipContent>{formatTooltip(item.label, item.count, percent)}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}

/**
 * Question × answer counts as a sequential heatmap (one hue, light → dark).
 * Every cell shows its number, so the table is its own accessible view.
 */
export function GridHeatmap({
  rows,
  columns,
  counts,
}: {
  rows: string[];
  columns: string[];
  counts: number[][];
}) {
  const max = Math.max(1, ...counts.flat());
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0.5 text-sm">
        <thead>
          <tr>
            <th />
            {columns.map((c, i) => (
              <th key={i} className="px-2 py-1.5 text-center text-xs font-medium text-muted-foreground">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri}>
              <td className="max-w-56 truncate py-1.5 pr-3 text-sm">{row}</td>
              {columns.map((_, ci) => {
                const value = counts[ri]?.[ci] ?? 0;
                const strength = value / max;
                return (
                  <td
                    key={ci}
                    className={cn(
                      'min-w-14 rounded-[4px] px-2 py-1.5 text-center tabular-nums',
                      strength > 0.55 ? 'text-white' : 'text-foreground',
                    )}
                    style={{
                      background:
                        value > 0
                          ? `color-mix(in oklab, var(--viz-1) ${Math.round(15 + strength * 85)}%, var(--background))`
                          : 'var(--muted)',
                    }}
                  >
                    {nf.format(value)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
