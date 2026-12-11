import { Skeleton } from "@ironrune/ui/components/skeleton";
import { getTranslations } from "next-intl/server";
import { Unavailable } from "@/components/layout/page-header";
import { getCabinetStatus } from "@/lib/api";
import { AttendanceChart } from "./attendance-chart";
import { CabinetLiveStatus } from "./cabinet-live-status";

const HEADING = "font-display text-2xl font-bold uppercase";

/** Live status (polled client-side) and attendance per hour. */
export async function CabinetSection() {
  const [t, status] = await Promise.all([getTranslations(), getCabinetStatus()]);
  if (!status) return <Unavailable>{t("Common.unavailable")}</Unavailable>;

  return (
    <div className="grid items-stretch gap-4 md:grid-cols-3">
      <div className="flex flex-col gap-4 bg-ink p-6 text-ink-foreground">
        <h3 className={HEADING}>{t("Home.liveTitle")}</h3>
        <CabinetLiveStatus initial={status} />
      </div>
      <div className="flex flex-col gap-4 bg-panel p-6 md:col-span-2">
        <div>
          <h3 className={HEADING}>{t("Cabinet.attendanceTitle")}</h3>
          <p className="text-sm text-muted-foreground">{t("Cabinet.attendanceDescription", { days: status.attendance.days })}</p>
        </div>
        <AttendanceChart byHour={status.attendance.byHour} />
      </div>
    </div>
  );
}

export function CabinetSectionSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Skeleton className="h-40 md:col-span-1" />
      <Skeleton className="h-40 md:col-span-2" />
    </div>
  );
}
