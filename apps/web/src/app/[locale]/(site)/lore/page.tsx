import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Chapter } from "@/components/lore/chapter";
import { FieldLines } from "@/components/lore/field-lines";
import { Industries } from "@/components/lore/industries";
import { LoreText } from "@/components/lore/lore-text";
import { Pillars } from "@/components/lore/pillars";
import { Link } from "@/i18n/navigation";
import { CHAPTERS } from "@/lib/lore";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: `${t("Nav.lore")} : ${t("Lore.title")}`, description: t("Lore.description") };
}

const POWERS = [
  { id: "pull", bar: "bg-primary" },
  { id: "push", bar: "bg-ice" },
  { id: "nova", bar: "bg-linear-to-r from-primary to-ice" },
] as const;

export default async function LorePage() {
  const t = await getTranslations();

  return (
    <main className="flex w-full flex-col gap-28 overflow-x-clip sm:gap-36">
      <header className="relative isolate flex min-h-[calc(100svh-4.25rem)] flex-col justify-end overflow-hidden">
        <FieldLines className="absolute inset-0 -z-10 size-full opacity-40 sm:opacity-80 lg:left-1/4" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-background to-transparent to-50%" />
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-40 pb-12">
          <h1 className="max-w-3xl font-display text-7xl leading-[0.9] font-bold text-balance uppercase sm:text-8xl lg:text-9xl">{t("Lore.title")}</h1>
          <p className="max-w-xl text-lg sm:text-xl">{t("Lore.description")}</p>
          <nav aria-label={t("Lore.chapters")} className="mt-4 border-t border-foreground/20 pt-4">
            <ol className="flex flex-wrap gap-x-6 gap-y-2 font-display tracking-[0.1em] uppercase">
              {CHAPTERS.map((id) => (
                <li key={id}>
                  <a href={`#${id}`} className="text-muted-foreground transition-colors hover:text-primary">
                    {t(`Lore.${id}.title`)}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>

      <Chapter id="ancients">
        <LoreText id="ancients.p1" />
        <LoreText id="ancients.p2" />
        <LoreText id="ancients.p3" />
      </Chapter>

      <Chapter id="pact">
        <LoreText id="pact.p1" />
        <LoreText id="pact.p2" />
      </Chapter>

      {/* The turning point: an empty, dark band between the two halves of the story. */}
      <section className="bg-ink text-ink-foreground [clip-path:polygon(0_3rem,100%_0,100%_calc(100%-3rem),0_100%)]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-40 sm:py-56">
          <p className="font-display text-lg tracking-[0.12em] text-ink-foreground/70 uppercase">{t("Lore.silence.era")}</p>
          <p className="max-w-4xl font-display text-5xl leading-none font-bold text-balance uppercase sm:text-7xl">{t("Lore.silence.quote")}</p>
        </div>
      </section>

      <Chapter id="corrosion" aside={<Pillars />}>
        <LoreText id="corrosion.p1" />
        <LoreText id="corrosion.p2" />
      </Chapter>

      <Chapter id="industry" aside={<Industries />}>
        <LoreText id="industry.p1" />
        <LoreText id="industry.p2" />
      </Chapter>

      <Chapter
        id="hero"
        aside={
          <dl className="grid gap-8 md:grid-cols-3">
            {POWERS.map(({ id, bar }) => (
              <div key={id} className="flex flex-col gap-3">
                <span aria-hidden className={`h-3 -skew-x-12 ${bar}`} />
                <dt className="font-display text-4xl leading-none font-bold uppercase">{t(`Lore.hero.${id}`)}</dt>
                <dd className="text-lg text-muted-foreground">{t(`Lore.hero.${id}Text`)}</dd>
              </div>
            ))}
          </dl>
        }
      >
        <LoreText id="hero.p1" />
        <LoreText id="hero.p2" />
      </Chapter>

      <Chapter
        id="end"
        aside={
          <div className="flex flex-wrap gap-4 lg:pl-64">
            <Link href="/play" className="-skew-x-12 bg-primary px-10 py-4 font-display text-2xl font-bold tracking-widest text-primary-foreground uppercase transition-colors hover:bg-ink hover:text-ink-foreground">
              <span className="inline-block skew-x-12">{t("Home.cta")} →</span>
            </Link>
            <Link href="/levels" className="-skew-x-12 border-2 border-foreground px-10 py-4 font-display text-2xl tracking-widest uppercase hover:bg-foreground hover:text-background">
              <span className="inline-block skew-x-12">{t("Lore.end.levels")}</span>
            </Link>
          </div>
        }
      >
        <LoreText id="end.p1" />
        <LoreText id="end.p2" />
      </Chapter>
    </main>
  );
}
