import { getFormatter } from "next-intl/server";
import type { ReactNode } from "react";

export interface BreakdownItem {
  key: string;
  label: ReactNode;
  value: number;
}

/** Ranked list with a proportional bar behind each row (share of the total). */
export async function BreakdownList({ items, empty }: { items: BreakdownItem[]; empty: ReactNode }) {
  const format = await getFormatter();
  const total = items.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>;

  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((item) => {
        const share = item.value / total;
        return (
          <li key={item.key} className="relative flex items-center justify-between gap-4 overflow-hidden rounded-md px-3 py-2 text-sm">
            <span aria-hidden className="absolute inset-y-0 left-0 rounded-md bg-primary/15" style={{ width: `${share * 100}%` }} />
            <span className="relative truncate">{item.label}</span>
            <span className="relative shrink-0 tabular-nums text-muted-foreground">
              {format.number(item.value)}
              <span className="ml-2 inline-block w-10 text-right text-xs">
                {format.number(share, { style: "percent", maximumFractionDigits: 0 })}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
