import { configDef, GAME_CONFIG_KEYS, VARIABLE_GROUPS, type VariableKey } from "@ironrune/shared";
import { Card } from "@ironrune/ui/components/card";
import { KpiCard, KpiCardSkeleton, KpiGrid } from "@ironrune/ui/components/kpi-card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { SlidersHorizontalIcon } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminPage, AdminSection } from "@/components/admin/admin-page";
import { entriesByKey, getAdminConfig } from "@/components/admin/config/config-data";
import { ConfigVersionKpis } from "@/components/admin/config/config-kpis";
import { ConfigRow } from "@/components/admin/config/config-row";
import { VariableControl } from "@/components/admin/config/variable-control";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.balancing");
  return { title: t("title") };
}

const VARIABLE_KEYS = GAME_CONFIG_KEYS.filter((key): key is VariableKey => configDef(key).kind === "variable");

async function Balancing() {
  const [t, config] = await Promise.all([getTranslations("Admin"), getAdminConfig()]);
  const now = new Date();
  const entries = entriesByKey(config);
  const items = VARIABLE_KEYS.map((key) => entries.get(key)!);

  return (
    <>
      <KpiGrid className="xl:grid-cols-3">
        <KpiCard
          icon={SlidersHorizontalIcon}
          tone={3}
          label={t("balancing.modified")}
          value={items.filter((item) => item.overridden).length}
          caption={t("balancing.modifiedCaption", { total: items.length })}
        />
        <ConfigVersionKpis config={config} items={items} now={now} />
      </KpiGrid>
      {VARIABLE_GROUPS.map((group) => (
        <AdminSection key={group} title={t(`config.groups.${group}`)}>
          <Card className="px-5 py-1">
            <ul className="divide-y">
              {VARIABLE_KEYS.filter((key) => configDef(key).group === group).map((key) => {
                const entry = entries.get(key)!;
                return (
                  <ConfigRow key={key} configKey={key} entry={entry} now={now} stacked>
                    <VariableControl
                      // Remount with the saved value after a refresh.
                      key={`${key}:${String(entry.value)}`}
                      configKey={key}
                      value={Number(entry.value)}
                      label={t(`config.items.${key}.label`)}
                    />
                  </ConfigRow>
                );
              })}
            </ul>
          </Card>
        </AdminSection>
      ))}
    </>
  );
}

function BalancingSkeleton() {
  return (
    <>
      <KpiGrid className="xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <KpiCardSkeleton key={i} />
        ))}
      </KpiGrid>
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-56" />
      ))}
    </>
  );
}

export default async function BalancingPage() {
  const t = await getTranslations("Admin.balancing");
  return (
    <AdminPage title={t("title")} description={t("description")}>
      <Suspense fallback={<BalancingSkeleton />}>
        <Balancing />
      </Suspense>
    </AdminPage>
  );
}
