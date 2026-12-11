import { SidebarInset, SidebarProvider } from "@ironrune/ui/components/sidebar";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { cookies } from "next/headers";
import { type ReactNode, Suspense } from "react";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { requireCurrentAdmin } from "@/lib/admin-api";

/** Server-side guard: no session, no panel (redirect to the login page). */
async function AdminShell({ children }: { children: ReactNode }) {
  const [admin, store] = await Promise.all([requireCurrentAdmin(), cookies()]);
  return (
    <SidebarProvider defaultOpen={store.get("sidebar_state")?.value !== "false"}>
      <AdminSidebar admin={admin} />
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-svh">
      <Skeleton className="hidden w-64 rounded-none md:block" />
      <div className="flex flex-1 flex-col gap-6 p-8">
        <Skeleton className="h-8 w-56" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminPanelLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
