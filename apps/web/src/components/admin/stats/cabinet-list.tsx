import type { AdminStats } from "@ironrune/shared";
import { getFormatter, getTranslations } from "next-intl/server";
import { cn } from "@ironrune/ui/lib/utils";

export async function CabinetList({ cabinets, now }: { cabinets: AdminStats["cabinets"]; now: Date }) {
  const [t, format] = await Promise.all([getTranslations("Admin.overview"), getFormatter()]);
  if (cabinets.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{t("noData")}</p>;
  return (
    <ul className="flex flex-col divide-y">
      {cabinets.map((cabinet) => {
        const state = !cabinet.online ? "offline" : cabinet.status === "playing" ? "playing" : "online";
        return (
          <li key={cabinet.id} className="flex items-center justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0">
            <span className="flex items-center gap-2.5">
              <span
                aria-hidden
                className={cn(
                  "size-2 rounded-full",
                  state === "offline" && "bg-muted-foreground/50",
                  state === "online" && "bg-success",
                  state === "playing" && "animate-pulse bg-chart-3",
                )}
              />
              <span className="font-medium">{cabinet.name}</span>
              <span className="text-muted-foreground">{t(state)}</span>
            </span>
            <span className="text-xs text-muted-foreground">
              {cabinet.lastSeenAt
                ? t("lastSeen", { time: format.relativeTime(new Date(cabinet.lastSeenAt), now) })
                : t("neverSeen")}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
