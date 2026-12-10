"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export function LocaleSwitcher() {
  const t = useTranslations("LocaleSwitcher");
  const current = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className="flex items-center gap-0.5 text-sm">
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={pathname}
          locale={locale}
          hrefLang={locale}
          aria-current={locale === current ? "true" : undefined}
          title={t(locale)}
          className="rounded px-1.5 py-0.5 uppercase text-muted-foreground transition-colors hover:text-foreground aria-[current]:text-foreground aria-[current]:font-medium"
        >
          {locale}
        </Link>
      ))}
    </nav>
  );
}
