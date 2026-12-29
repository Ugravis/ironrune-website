import { Skeleton } from "@ironrune/ui/components/skeleton";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getArenaProps } from "@/components/bestiary/arena-data";
import { CombatArena } from "@/components/three/combat/combat-arena";
import { Link } from "@/i18n/navigation";

const ARENA_CLASS = "relative h-[60svh] lg:h-auto";

/** Apart from the hero: boss HP are read at request time, the text around stays static. */
async function HeroArena() {
  const [t, arena] = await Promise.all([getTranslations("Bestiary"), getArenaProps()]);
  return (
    <CombatArena
      {...arena}
      mode="cycle"
      autoAttack
      followPointer
      switcher={{ choose: t("choose"), previous: t("previous"), next: t("next") }}
      className={ARENA_CLASS}
    />
  );
}

export async function HomeHero() {
  const t = await getTranslations();

  return (
    <section className="relative grid overflow-hidden lg:min-h-[calc(100svh-4.25rem)] lg:grid-cols-[3fr_2fr]">
      {/* Ice glow and a floor line, so the enemy stands in the page rather than in a box. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_30%_55%,var(--glow),transparent_60%)]" />
      <Suspense fallback={<Skeleton className={`${ARENA_CLASS} bg-foreground/5`} />}>
        <HeroArena />
      </Suspense>
      <div className="relative flex flex-col justify-center gap-8 px-6 py-12 lg:pr-12">
        <h1 className="font-display text-5xl leading-none font-bold uppercase sm:text-7xl">
          <span className="sr-only">{t("Metadata.title")} — </span>
          {t("Home.tagline")}
        </h1>
        <p className="max-w-md text-lg text-muted-foreground">{t("Home.pitch")}</p>
        <div className="flex flex-wrap gap-4">
          <Link
            href="/play"
            className="-skew-x-12 bg-primary px-10 py-4 font-display text-2xl font-bold tracking-widest text-primary-foreground uppercase transition-colors hover:bg-ink"
          >
            <span className="inline-block skew-x-12">{t("Home.cta")} →</span>
          </Link>
          <Link
            href="/leaderboard"
            className="-skew-x-12 border-2 border-foreground px-10 py-4 font-display text-2xl tracking-widest uppercase hover:bg-foreground hover:text-background"
          >
            <span className="inline-block skew-x-12">{t("Home.ctaSecondary")}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
