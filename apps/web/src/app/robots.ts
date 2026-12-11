import type { MetadataRoute } from "next";
import { env } from "@/env";
import { routing } from "@/i18n/routing";

/** Only read by crawlers when the site sits at the domain root; the sitemap link works either way. */
export default function robots(): MetadataRoute.Robots {
  const base = env.NEXT_PUBLIC_BASE_PATH;
  return {
    rules: {
      userAgent: "*",
      disallow: [`${base}/api/`, ...routing.locales.map((l) => `${base}/${l}/admin`)],
    },
    sitemap: `${env.NEXT_PUBLIC_SITE_URL}/sitemap.xml`,
  };
}
