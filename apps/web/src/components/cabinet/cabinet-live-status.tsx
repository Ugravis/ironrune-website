"use client";

import { cabinetStatusResponseSchema, type CabinetStatusResponse } from "@ironrune/shared";
import { cn } from "@ironrune/ui/lib/utils";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { env } from "@/env";

/** Matches the API cache TTL for `/v1/cabinet/status`. */
const POLL_MS = 10_000;

function useCabinetStatus(initial: CabinetStatusResponse) {
  const [status, setStatus] = useState(initial);

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/v1/cabinet/status`);
        if (!res.ok) return;
        const parsed = cabinetStatusResponseSchema.safeParse(await res.json());
        if (parsed.success && !cancelled) setStatus(parsed.data);
      } catch {
        // Keep the last known status; the next tick retries.
      }
    };
    const id = setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelled = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return status;
}

export function CabinetLiveStatus({ initial }: { initial: CabinetStatusResponse }) {
  const t = useTranslations("Cabinet");
  const format = useFormatter();
  const { online, playing, lastSeenAt } = useCabinetStatus(initial);
  const state = !online ? "offline" : playing ? "playing" : "idle";

  return (
    <div className="flex flex-col gap-1" aria-live="polite">
      <p className="flex items-center gap-2 text-lg font-medium">
        <span className="relative flex size-3" aria-hidden>
          {state === "playing" && (
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
          )}
          <span
            className={cn(
              "relative inline-flex size-3 rounded-full",
              state === "offline" ? "bg-muted-foreground" : state === "playing" ? "bg-primary" : "bg-success",
            )}
          />
        </span>
        {t(state)}
      </p>
      {lastSeenAt && (
        <p className="text-sm text-muted-foreground">
          {t("lastSeen", { time: format.dateTime(new Date(lastSeenAt), { dateStyle: "short", timeStyle: "short" }) })}
        </p>
      )}
    </div>
  );
}
