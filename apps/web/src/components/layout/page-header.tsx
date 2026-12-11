import type { ReactNode } from "react";

export function PageHeader({ title, description }: { title: ReactNode; description?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <span aria-hidden className="h-2 w-16 -skew-x-12 bg-primary" />
      <h1 className="font-display text-5xl leading-none font-bold uppercase sm:text-6xl">{title}</h1>
      {description && <p className="max-w-2xl text-lg text-muted-foreground">{description}</p>}
    </div>
  );
}

/** Section title used across the public pages. */
export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <h2 className="font-display text-4xl leading-none font-bold uppercase sm:text-5xl">{children}</h2>
      {action}
    </div>
  );
}

/** Shown in place of a section when the API cannot be reached. */
export function Unavailable({ children }: { children: ReactNode }) {
  return <p className="border border-dashed p-6 text-center text-sm text-muted-foreground">{children}</p>;
}
