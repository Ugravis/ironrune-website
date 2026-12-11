import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader, SectionTitle } from "@/components/layout/page-header";
import { BESTIARY } from "@/lib/bestiary";
import { DUNGEONS } from "@/lib/levels";
import { MemberList } from "@/components/team/member-list";
import { AUTHORS, GITHUB_URL, MMI_URL, SPARKLY_URL } from "@/lib/project";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Team");
  return { title: t("title"), description: t("description") };
}

export default async function TeamPage() {
  const t = await getTranslations("Team");
  const facts = [
    { value: AUTHORS.length, label: t("factDevs") },
    { value: DUNGEONS.length, label: t("factLevels") },
    { value: BESTIARY.length, label: t("factFoes") },
  ];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-20 px-4 py-12">
      <PageHeader title={t("title")} description={t("description")} />

      <section className="grid gap-10 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-4 text-lg">
          <SectionTitle>{t("projectTitle")}</SectionTitle>
          <p>
            {t.rich("projectIntro", {
              mmi: (chunks) => (
                <a href={MMI_URL} target="_blank" rel="noopener" className="text-primary underline-offset-4 hover:underline">
                  {chunks}
                </a>
              ),
            })}
          </p>
          <p className="text-muted-foreground">{t("projectSite")}</p>
        </div>
        <dl className="grid grid-cols-3 content-center gap-4 lg:grid-cols-1">
          {facts.map((fact) => (
            <div key={fact.label} className="flex flex-col-reverse border-l-8 border-primary bg-panel px-3 py-4 sm:px-5">
              <dt className="font-display text-xs tracking-[0.2em] text-muted-foreground uppercase sm:text-sm">{fact.label}</dt>
              <dd className="font-display text-5xl leading-none font-bold">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <SectionTitle>{t("membersTitle")}</SectionTitle>
        <MemberList label={(name) => t("linkedin", { name })} />
      </section>

      <section className="flex flex-col items-start gap-6 bg-ink p-8 text-ink-foreground sm:p-12 [clip-path:polygon(0_0,100%_0,100%_85%,95%_100%,0_100%)]">
        <h2 className="font-display text-4xl font-bold uppercase sm:text-5xl">{t("moreTitle")}</h2>
        <p className="max-w-xl text-lg text-ink-foreground/70">{t("moreText")}</p>
        <div className="flex flex-wrap gap-4">
          <a
            href={SPARKLY_URL}
            target="_blank"
            rel="noopener"
            className="-skew-x-12 bg-primary px-8 py-3 font-display text-lg font-bold tracking-[0.2em] text-primary-foreground uppercase hover:bg-ink-foreground hover:text-ink"
          >
            <span className="inline-block skew-x-12">{t("sparkly")} →</span>
          </a>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener"
            className="-skew-x-12 border-2 border-ink-foreground px-8 py-3 font-display text-lg tracking-[0.2em] uppercase hover:bg-ink-foreground hover:text-ink"
          >
            <span className="inline-block skew-x-12">{t("github")}</span>
          </a>
        </div>
      </section>
    </main>
  );
}
