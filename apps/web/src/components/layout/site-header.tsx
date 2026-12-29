import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Link } from "@/i18n/navigation";
import { NAV } from "@/lib/project";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileNav } from "./mobile-nav";
import { NavLink } from "./nav-link";

export async function SiteHeader() {
  const t = await getTranslations();
  const items = NAV.map((key) => ({ href: `/${key}`, label: t(`Nav.${key}`) }));

  return (
    <header className="sticky top-0 z-40 bg-ink text-ink-foreground">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label={t("Nav.home")} className="shrink-0 py-2.5">
          <Logo alt={t("Metadata.title")} className="w-14" />
        </Link>
        <div className="flex items-center gap-2 sm:gap-4 lg:gap-6">
          <nav aria-label={t("Nav.label")} className="hidden items-center gap-5 font-display text-sm tracking-[0.2em] uppercase lg:flex xl:gap-6 xl:tracking-[0.25em]">
            {items.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                className="border-b-2 border-transparent py-1 text-ink-foreground/70 transition-colors hover:text-ink-foreground"
                activeClassName="border-primary text-ink-foreground"
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          {/* Instant color swap: a fade would cross red text over a red fill mid-way and flicker. */}
          <Link
            href="/play"
            className="hidden -skew-x-12 bg-primary px-4 py-1.5 font-display text-sm font-bold tracking-[0.2em] text-primary-foreground uppercase hover:bg-ink-foreground hover:text-ink sm:block"
          >
            <span className="inline-block skew-x-12">{t("Home.cta")}</span>
          </Link>
          <ThemeToggle label={t("Nav.theme")} />
          {/* usePathname needs the request URL on dynamic routes. */}
          <Suspense fallback={<span className="w-14" />}>
            <LocaleSwitcher />
          </Suspense>
          <MobileNav items={items} label={t("Nav.menu")} playLabel={t("Home.cta")} />
        </div>
      </div>
      <div aria-hidden className="h-1 bg-linear-to-r from-primary via-primary to-ice" />
    </header>
  );
}
