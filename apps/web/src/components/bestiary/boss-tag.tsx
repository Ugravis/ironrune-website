import { cn } from "@ironrune/ui/lib/utils";
import { SkullIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Red slanted label that sets bosses apart from regular enemies. */
export function BossTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-block w-fit -skew-x-12 bg-primary px-4 py-1 font-display font-bold tracking-[0.2em] text-primary-foreground uppercase", className)}>
      <span className="flex skew-x-12 items-center gap-2">
        <SkullIcon aria-hidden className="size-[1em]" />
        {children}
      </span>
    </span>
  );
}
