import { Skeleton } from "@ironrune/ui/components/skeleton";
import { getTranslations } from "next-intl/server";
import { CabinetLiveStatus } from "@/components/cabinet/cabinet-live-status";
import { getCabinetStatus } from "@/lib/api";

const PANEL = "flex flex-col gap-4 bg-foreground p-6 text-background [clip-path:polygon(0_0,100%_0,100%_92%,88%_100%,0_100%)]";

/** Live status and hourly attendance on a dark panel. */
export async function LiveCabinet() {
  const [t, status] = await Promise.all([getTranslations(), getCabinetStatus()]);
  const peak = status ? Math.max(1, ...status.attendance.byHour.map((h) => h.games)) : 1;

  return (
    <section className={PANEL}>
      <h2 className="font-display text-3xl font-bold uppercase">{t("Home.liveTitle")}</h2>
      {status ? (
        <>
          <CabinetLiveStatus initial={status} />
          <div className="mt-auto flex h-32 items-end gap-0.5" role="img" aria-label={t("Cabinet.attendanceTitle")}>
            {status.attendance.byHour.map((h) => (
              <div
                key={h.hour}
                title={`${t("Cabinet.hour", { hour: h.hour })} · ${h.games}`}
                className="flex-1 bg-gradient-to-t from-primary to-ice"
                style={{ height: `${Math.max(1, (h.games / peak) * 100)}%` }}
              />
            ))}
          </div>
          <p className="text-sm text-background/60">
            {t("Cabinet.attendanceTitle")} · {t("Cabinet.attendanceDescription", { days: status.attendance.days })}
          </p>
        </>
      ) : (
        <p className="text-background/60">{t("Common.unavailable")}</p>
      )}
    </section>
  );
}

export function LiveCabinetSkeleton() {
  return <Skeleton className="h-72" />;
}
