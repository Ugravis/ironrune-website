"use client";

import type { SwitchKey } from "@ironrune/shared";
import { Switch } from "@ironrune/ui/components/switch";
import { useTranslations } from "next-intl";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { setConfigValue } from "@/app/[locale]/admin/(panel)/config-actions";
import { useRouter } from "@/i18n/navigation";

export function ConfigSwitch({ configKey, value, label }: { configKey: SwitchKey; value: boolean; label: string }) {
  const t = useTranslations("Admin.switches");
  const router = useRouter();
  const [optimistic, setOptimistic] = useOptimistic(value);
  const [pending, start] = useTransition();

  const toggle = (next: boolean) =>
    start(async () => {
      setOptimistic(next);
      const result = await setConfigValue(configKey, next);
      if (!result.ok) {
        toast.error(t("error"));
        return;
      }
      toast.success(next ? t("on", { label }) : t("off", { label }));
      router.refresh();
    });

  return <Switch checked={optimistic} onCheckedChange={toggle} disabled={pending} aria-label={label} />;
}
