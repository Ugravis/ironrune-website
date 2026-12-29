import type { MetadataRoute } from "next";
import { env } from "@/env";
import { routing } from "@/i18n/routing";

/** Public pages only: admin, API and per-game summaries stay out. */
const PAGES = ["", "/play", "/leaderboard", "/lore", "/levels", "/bestiary", "/stats", "/reviews", "/team"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((page) => ({
    url: `${env.NEXT_PUBLIC_SITE_URL}/${routing.defaultLocale}${page}`,
    alternates: {
      languages: Object.fromEntries(routing.locales.map((l) => [l, `${env.NEXT_PUBLIC_SITE_URL}/${l}${page}`])),
    },
  }));
}
