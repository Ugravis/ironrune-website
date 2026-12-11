"use client";

import { useLocale } from "next-intl";
import { useEffect, useRef } from "react";
import { env } from "@/env";
import { usePathname } from "@/i18n/navigation";

/**
 * Counts a page view on every client navigation of the public site.
 * No cookie, no third party: the API keeps the path, locale, device class and referrer host.
 */
export function PageViewTracker() {
  const pathname = usePathname();
  const locale = useLocale();
  /** Last page sent: React re-runs effects in dev, a page counts once. */
  const last = useRef<string | null>(null);

  useEffect(() => {
    const key = `${locale}${pathname}`;
    if (last.current === key) return;
    const referrer = last.current === null ? document.referrer || undefined : undefined;
    last.current = key;
    void fetch(`${env.NEXT_PUBLIC_API_URL}/v1/analytics/pageview`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path: pathname, locale, referrer }),
      keepalive: true,
    }).catch(() => null);
  }, [pathname, locale]);

  return null;
}
