import { cn } from '@/lib/utils';

// Preview is a fixed reference layout, intentionally independent of whatever
// fields the user is building in the Build tab — it does not reflect their
// in-progress survey, only this static sample form. Each field's label is
// shown in all 5 app languages stacked, matching the reference tool.
const PREVIEW_FIELDS: string[][] = [
  ['Số thẻ', 'User ID', '工號', 'ဝန်ထမ်းအမှတ်', 'ID pengguna'],
  ['Họ tên', 'Full Name', '姓名', 'အမည်', 'Nama lengkap'],
  ['Đơn vị', 'Department', '部門', 'ဌာန', 'Departemen'],
  ['Nhà máy', 'Factory', '廠區', 'စက်ရုံ', 'Pabrik'],
];

function pairRows<T>(items: T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2));
  }
  return rows;
}

export function PreviewTab() {
  const rows = pairRows(PREVIEW_FIELDS);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="overflow-hidden rounded-lg border">
        {rows.map((row, index) => (
          <div key={row.map((lines) => lines[0]).join('-')} className={cn('grid grid-cols-2 divide-x', index > 0 && 'border-t')}>
            {row.map((lines) => (
              <div key={lines[0]} className="px-4 py-3">
                <div className="grid grid-cols-[minmax(80px,45%)_1fr] items-center gap-3">
                  <div className="flex flex-col gap-0.5 text-sm text-foreground">
                    {lines.map((line) => (
                      <span key={line}>{line}</span>
                    ))}
                  </div>
                  <input disabled className="h-9 w-full rounded-md border bg-muted/40 px-3 text-sm" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
