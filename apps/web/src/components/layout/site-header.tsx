import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";

const NAV = ["bestiary", "leaderboard", "stats", "reviews"] as const;

export async function SiteHeader() {
  const t = await getTranslations();

  return (
    <header className="sticky top-0 z-40 bg-foreground text-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label={t("Nav.home")} className="shrink-0 py-2.5">
          <Logo alt={t("Metadata.title")} className="w-14" />
        </Link>
        <div className="flex items-center gap-4 sm:gap-6">
          <nav aria-label={t("Nav.label")} className="flex items-center gap-3 font-display text-xs tracking-[0.15em] uppercase sm:gap-6 sm:text-sm sm:tracking-[0.25em]">
            {NAV.map((key) => (
              <Link key={key} href={`/${key}`} className="text-background/70 transition-colors hover:text-background">
                {t(`Nav.${key}`)}
              </Link>
            ))}
          </nav>
          <Link
            href="/play"
            className="hidden -skew-x-12 bg-primary px-4 py-1.5 font-display text-sm font-bold tracking-[0.2em] text-primary-foreground uppercase transition-colors hover:bg-background hover:text-foreground sm:block"
          >
            <span className="inline-block skew-x-12">{t("Home.cta")}</span>
          </Link>
          {/* usePathname needs the request URL on dynamic routes. */}
          <Suspense fallback={<span className="w-14" />}>
            <LocaleSwitcher />
          </Suspense>
        </div>
      </div>
      <div aria-hidden className="h-1 bg-gradient-to-r from-primary via-primary to-ice" />
    </header>
  );
}
