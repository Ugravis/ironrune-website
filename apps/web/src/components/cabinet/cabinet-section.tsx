import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@ironrune/ui/components/card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { getTranslations } from "next-intl/server";
import { Unavailable } from "@/components/layout/page-header";
import { getCabinetStatus } from "@/lib/api";
import { AttendanceChart } from "./attendance-chart";
import { CabinetLiveStatus } from "./cabinet-live-status";

/** Live status (polled client-side) and attendance per hour. */
export async function CabinetSection() {
  const [t, status] = await Promise.all([getTranslations(), getCabinetStatus()]);
  if (!status) return <Unavailable>{t("Common.unavailable")}</Unavailable>;

  return (
    <div className="grid items-start gap-4 md:grid-cols-3">
      <Card className="md:col-span-1">
        <CardHeader>
          <CardTitle>{t("Home.liveTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <CabinetLiveStatus initial={status} />
        </CardContent>
      </Card>
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>{t("Cabinet.attendanceTitle")}</CardTitle>
          <CardDescription>
            {t("Cabinet.attendanceDescription", { days: status.attendance.days })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AttendanceChart byHour={status.attendance.byHour} />
        </CardContent>
      </Card>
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
