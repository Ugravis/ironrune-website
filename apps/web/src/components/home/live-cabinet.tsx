import { Skeleton } from "@ironrune/ui/components/skeleton";
import { getTranslations } from "next-intl/server";
import { CabinetLiveStatus } from "@/components/cabinet/cabinet-live-status";
import { getCabinetStatus } from "@/lib/api";

const PANEL = "flex flex-col gap-4 bg-ink p-6 text-ink-foreground [clip-path:polygon(0_0,100%_0,100%_92%,88%_100%,0_100%)]";
/** Hours labelled under the bars. */
const TICKS = new Set([0, 6, 12, 18]);

/** Live status and hourly attendance on a dark panel. */
export async function LiveCabinet() {
  const [t, status] = await Promise.all([getTranslations(), getCabinetStatus()]);

  return (
    <section className={PANEL}>
      <h2 className="font-display text-3xl font-bold uppercase">{t("Home.liveTitle")}</h2>
      {status ? (
        <>
          <CabinetLiveStatus initial={status} />
          <AttendanceBars byHour={status.attendance.byHour} label={t("Cabinet.attendanceTitle")} />
          <p className="text-sm text-ink-foreground/60">
            {t("Cabinet.attendanceTitle")} · {t("Cabinet.attendanceDescription", { days: status.attendance.days })}
          </p>
        </>
      ) : (
        <p className="text-ink-foreground/60">{t("Common.unavailable")}</p>
      )}
    </section>
  );
}

/** Bars scaled to the busiest hour, with that peak and the hours written on the axes. */
async function AttendanceBars({ byHour, label }: { byHour: { hour: number; games: number }[]; label: string }) {
  const t = await getTranslations("Cabinet");
  const peak = Math.max(1, ...byHour.map((h) => h.games));

  return (
    <figure className="mt-auto flex flex-col gap-1.5">
      <figcaption className="flex justify-between font-display text-xs tracking-[0.2em] text-ink-foreground/60 uppercase">
        <span>{t("perHour")}</span>
        <span>{t("peak", { count: peak })}</span>
      </figcaption>
      {/* Dashed line marks the peak, the bars are drawn as a share of it. */}
      <div role="img" aria-label={label} className="relative flex h-32 items-end gap-0.5 border-t border-dashed border-ink-foreground/25">
        {byHour.map((h) => (
          <div key={h.hour} className="group relative flex h-full flex-1 items-end">
            <div
              title={t("barTitle", { hour: h.hour, count: h.games })}
              className="w-full bg-linear-to-t from-primary to-ice group-hover:from-ice group-hover:to-ice"
              style={{ height: `${Math.max(1, (h.games / peak) * 100)}%` }}
            />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 bg-ink-foreground px-1.5 py-0.5 text-xs whitespace-nowrap text-ink tabular-nums group-hover:block">
              {t("barTitle", { hour: h.hour, count: h.games })}
            </span>
          </div>
        ))}
      </div>
      <div aria-hidden className="flex gap-0.5 text-xs text-ink-foreground/60 tabular-nums">
        {byHour.map((h) => (
          <span key={h.hour} className="flex-1 overflow-visible whitespace-nowrap">
            {TICKS.has(h.hour) ? t("hour", { hour: h.hour }) : ""}
          </span>
        ))}
      </div>
    </figure>
  );
}

export function LiveCabinetSkeleton() {
  return <Skeleton className="h-72" />;
}
