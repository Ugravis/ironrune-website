import type { ComponentProps, ReactNode } from "react";
import { Link } from "@/i18n/navigation";

type Href = ComponentProps<typeof Link>["href"];

/** Segmented control whose state lives in the URL (filters, tabs). */
export function LinkTabs({
  label,
  items,
}: {
  label: string;
  items: { key: string; label: ReactNode; href: Href; active: boolean }[];
}) {
  return (
    <nav aria-label={label} className="inline-flex w-fit flex-wrap self-start rounded-lg bg-muted p-1 text-sm">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          scroll={false}
          aria-current={item.active ? "page" : undefined}
          className="rounded-md px-3 py-1 text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
