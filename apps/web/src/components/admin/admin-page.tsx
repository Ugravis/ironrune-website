import { cn } from "@ironrune/ui/lib/utils";
import { Separator } from "@ironrune/ui/components/separator";
import { SidebarTrigger } from "@ironrune/ui/components/sidebar";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

interface AdminPageProps {
  title: ReactNode;
  description?: ReactNode;
  /** Filters or buttons shown on the right of the title. */
  actions?: ReactNode;
  children: ReactNode;
}

/** Admin page frame: top bar with the sidebar toggle, title row, then content. */
export async function AdminPage({ title, description, actions, children }: AdminPageProps) {
  const t = await getTranslations("Admin.nav");
  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur">
        <SidebarTrigger className="-ml-1" aria-label={t("toggle")} />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <h1 className="truncate text-sm font-medium">{title}</h1>
      </header>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-3xl font-bold uppercase">{title}</h2>
            {description && <div className="text-sm text-muted-foreground">{description}</div>}
          </div>
          {actions}
        </div>
        {children}
      </div>
    </>
  );
}

/** Titled block inside an admin page, like "Community" in the KPI screenshots. */
export function AdminSection({
  title,
  action,
  className,
  children,
}: {
  title: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex flex-col gap-4", className)}>
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-base font-medium text-muted-foreground">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
