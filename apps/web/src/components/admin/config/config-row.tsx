import type { AdminConfigEntry, GameConfigKey } from "@ironrune/shared";
import { Badge } from "@ironrune/ui/components/badge";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

/** Label, description and last edit of a config key, with its control on the side. */
export async function ConfigRow({
  configKey,
  entry,
  now,
  stacked = false,
  children,
}: {
  configKey: GameConfigKey;
  entry: AdminConfigEntry;
  now: Date;
  /** Control under the text instead of on its right (wide controls). */
  stacked?: boolean;
  children: ReactNode;
}) {
  const [t, format] = await Promise.all([getTranslations("Admin"), getFormatter()]);
  return (
    <li className={stacked ? "flex flex-col gap-3 py-4" : "flex items-center justify-between gap-6 py-4"}>
      <div className="flex min-w-0 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {t(`config.items.${configKey}.label`)}
          {entry.overridden && <Badge variant="secondary">{t("switches.modified")}</Badge>}
        </span>
        <span className="text-sm text-muted-foreground">{t(`config.items.${configKey}.description`)}</span>
        {entry.updatedAt && (
          <span className="text-xs text-muted-foreground/80">
            {t("switches.updated", {
              time: format.relativeTime(new Date(entry.updatedAt), now),
              by: entry.updatedBy ?? "—",
            })}
          </span>
        )}
      </div>
      {children}
    </li>
  );
}
