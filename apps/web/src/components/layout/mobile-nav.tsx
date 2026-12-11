"use client";

import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@ironrune/ui/components/sheet";
import { Menu } from "lucide-react";
import { Link } from "@/i18n/navigation";

/** Below `md` the nav does not fit the bar: it opens from the top instead. */
export function MobileNav({ items, label, playLabel }: { items: { href: string; label: string }[]; label: string; playLabel: string }) {
  return (
    <Sheet>
      <SheetTrigger aria-label={label} className="grid size-9 place-items-center md:hidden">
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent side="top" className="gap-0 border-none bg-ink pt-14 pb-6 text-ink-foreground">
        <SheetTitle className="sr-only">{label}</SheetTitle>
        <nav aria-label={label} className="flex flex-col px-6">
          {items.map((item) => (
            <SheetClose asChild key={item.href}>
              <Link href={item.href} className="border-b border-ink-foreground/10 py-3 font-display text-2xl tracking-[0.2em] uppercase">
                {item.label}
              </Link>
            </SheetClose>
          ))}
          <SheetClose asChild>
            <Link href="/play" className="mt-6 -skew-x-12 bg-primary px-6 py-3 text-center font-display text-xl font-bold tracking-[0.2em] text-primary-foreground uppercase">
              <span className="inline-block skew-x-12">{playLabel}</span>
            </Link>
          </SheetClose>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
