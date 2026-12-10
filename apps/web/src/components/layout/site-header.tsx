import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";

export async function SiteHeader() {
  const t = await getTranslations();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/" className="font-semibold tracking-tight">
          {t("Metadata.title")}
        </Link>
        <div className="flex items-center gap-3 sm:gap-4">
          <nav aria-label={t("Nav.label")} className="flex items-center gap-3 text-sm sm:gap-4">
            <Link href="/leaderboard" className="text-muted-foreground transition-colors hover:text-foreground">
              {t("Nav.leaderboard")}
            </Link>
            <Link href="/stats" className="text-muted-foreground transition-colors hover:text-foreground">
              {t("Nav.stats")}
            </Link>
            <Link href="/reviews" className="text-muted-foreground transition-colors hover:text-foreground">
              {t("Nav.reviews")}
            </Link>
          </nav>
          {/* usePathname needs the request URL on dynamic routes. */}
          <Suspense fallback={<span className="w-14" />}>
            <LocaleSwitcher />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
