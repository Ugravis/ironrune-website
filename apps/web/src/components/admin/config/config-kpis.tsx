import type { AdminConfig, AdminConfigEntry } from "@ironrune/shared";
import { KpiCard } from "@ironrune/ui/components/kpi-card";
import { GitCommitHorizontalIcon, HistoryIcon } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { lastChange } from "./config-data";

/** Version and last edit cards, shared by the switches and balancing pages. */
export async function ConfigVersionKpis({ config, items, now }: { config: AdminConfig; items: AdminConfigEntry[]; now: Date }) {
  const [t, format] = await Promise.all([getTranslations("Admin.switches"), getFormatter()]);
  const last = lastChange(items);
  return (
    <>
      <KpiCard
        icon={GitCommitHorizontalIcon}
        tone={4}
        label={t("version")}
        value={`v${config.version}`}
        caption={t("versionCaption")}
      />
      <KpiCard
        icon={HistoryIcon}
        tone={5}
        label={t("lastChange")}
        value={
          <span className="text-2xl">{last?.updatedAt ? format.relativeTime(new Date(last.updatedAt), now) : t("never")}</span>
        }
        caption={t("lastChangeCaption", { by: last?.updatedBy ?? "none" })}
      />
    </>
  );
}
