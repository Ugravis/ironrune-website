import { configDef, GAME_CONFIG_KEYS, SWITCH_GROUPS, type SwitchKey } from "@ironrune/shared";
import { Card } from "@ironrune/ui/components/card";
import { KpiCard, KpiCardSkeleton, KpiGrid } from "@ironrune/ui/components/kpi-card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { MapIcon, PuzzleIcon } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminPage, AdminSection } from "@/components/admin/admin-page";
import { ConfigVersionKpis } from "@/components/admin/config/config-kpis";
import { ConfigRow } from "@/components/admin/config/config-row";
import { ConfigSwitch } from "@/components/admin/config/config-switch";
import { entriesByKey, getAdminConfig } from "@/components/admin/config/config-data";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.switches");
  return { title: t("title") };
}

const SWITCH_KEYS = GAME_CONFIG_KEYS.filter((key): key is SwitchKey => configDef(key).kind === "switch");

async function Switches() {
  const [t, config] = await Promise.all([getTranslations("Admin"), getAdminConfig()]);
  const now = new Date();
  const entries = entriesByKey(config);
  const items = SWITCH_KEYS.map((key) => entries.get(key)!);
  const on = (keys: SwitchKey[]) => keys.filter((key) => entries.get(key)?.value === true).length;
  const levels = SWITCH_KEYS.filter((key) => configDef(key).group === "levels");
  const features = SWITCH_KEYS.filter((key) => configDef(key).group !== "levels");

  return (
    <>
      <KpiGrid>
        <KpiCard icon={MapIcon} tone={1} label={t("switches.levelsOn")} value={`${on(levels)} / ${levels.length}`} />
        <KpiCard icon={PuzzleIcon} tone={2} label={t("switches.featuresOn")} value={`${on(features)} / ${features.length}`} />
        <ConfigVersionKpis config={config} items={items} now={now} />
      </KpiGrid>
      <div className="grid gap-6 lg:grid-cols-2">
        {SWITCH_GROUPS.map((group) => (
          <AdminSection key={group} title={t(`config.groups.${group}`)}>
            <Card className="px-5 py-1">
              <ul className="divide-y">
                {SWITCH_KEYS.filter((key) => configDef(key).group === group).map((key) => {
                  const entry = entries.get(key)!;
                  return (
                    <ConfigRow key={key} configKey={key} entry={entry} now={now}>
                      <ConfigSwitch
                        configKey={key}
                        value={entry.value === true}
                        label={t(`config.items.${key}.label`)}
                      />
                    </ConfigRow>
                  );
                })}
              </ul>
            </Card>
          </AdminSection>
        ))}
      </div>
    </>
  );
}

function SwitchesSkeleton() {
  return (
    <>
      <KpiGrid>
        {Array.from({ length: 4 }, (_, i) => (
          <KpiCardSkeleton key={i} />
        ))}
      </KpiGrid>
      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-64" />
        ))}
      </div>
    </>
  );
}

export default async function SwitchesPage() {
  const t = await getTranslations("Admin.switches");
  return (
    <AdminPage title={t("title")} description={t("description")}>
      <Suspense fallback={<SwitchesSkeleton />}>
        <Switches />
      </Suspense>
    </AdminPage>
  );
}
