"use client";

import { configValueSchema, type VariableKey, variableDef } from "@ironrune/shared";
import { Button } from "@ironrune/ui/components/button";
import { Input } from "@ironrune/ui/components/input";
import { Slider } from "@ironrune/ui/components/slider";
import { RotateCcwIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { resetConfigValue, setConfigValue } from "@/app/[locale]/admin/(panel)/config-actions";
import { useRouter } from "@/i18n/navigation";

interface VariableControlProps {
  configKey: VariableKey;
  value: number;
  label: string;
}

/** Slider + exact input, saved explicitly (balancing changes are deliberate). */
export function VariableControl({ configKey, value, label }: VariableControlProps) {
  const t = useTranslations("Admin");
  const format = useFormatter();
  const router = useRouter();
  const id = useId();
  const def = variableDef(configKey);
  const [draft, setDraft] = useState(value);
  const [pending, start] = useTransition();
  const dirty = draft !== value;
  const valid = configValueSchema(configKey).safeParse(draft).success;
  const unit = (v: number) =>
    t(`config.units.${def.unit ?? "none"}`, { value: format.number(v, { maximumFractionDigits: 2 }) });

  const run = (action: () => Promise<{ ok: boolean }>, success: string) =>
    start(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(t("balancing.error"));
        return;
      }
      toast.success(success);
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex flex-1 items-center gap-3">
        <span className="w-14 shrink-0 text-right text-xs text-muted-foreground tabular-nums">{unit(def.min)}</span>
        <Slider
          min={def.min}
          max={def.max}
          step={def.step}
          value={[draft]}
          onValueChange={([next]) => next !== undefined && setDraft(next)}
          aria-label={label}
          className="flex-1"
        />
        <span className="w-14 shrink-0 text-xs text-muted-foreground tabular-nums">{unit(def.max)}</span>
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          min={def.min}
          max={def.max}
          step={def.step}
          value={Number.isNaN(draft) ? "" : draft}
          onChange={(e) => setDraft(e.currentTarget.valueAsNumber)}
          aria-invalid={!valid}
          className="w-24 tabular-nums"
        />
        <Button
          size="sm"
          onClick={() => run(() => setConfigValue(configKey, draft), t("balancing.saved"))}
          disabled={!dirty || !valid || pending}
        >
          {t("balancing.save")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() =>
            run(async () => {
              const result = await resetConfigValue(configKey);
              if (result.ok) setDraft(def.default);
              return result;
            }, t("balancing.resetDone"))
          }
          disabled={(value === def.default && !dirty) || pending}
          title={t("balancing.default", { value: unit(def.default) })}
        >
          <RotateCcwIcon />
          <span className="sr-only sm:not-sr-only">{t("balancing.reset")}</span>
        </Button>
      </div>
    </div>
  );
}
