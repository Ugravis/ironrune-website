import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import type { Chapter as ChapterId } from "@/lib/lore";

/** One chapter: when it happens on the left, what happens on the right. */
export async function Chapter({ id, children, aside }: { id: ChapterId; children: ReactNode; aside?: ReactNode }) {
  const t = await getTranslations("Lore");

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mx-auto w-full max-w-6xl scroll-mt-24 px-4">
      <div className="grid gap-x-12 gap-y-4 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <p className="border-t-4 border-primary pt-3 font-display text-lg leading-tight tracking-[0.12em] uppercase lg:self-start">{t(`${id}.era`)}</p>
        <div className="flex max-w-2xl flex-col gap-6 text-lg leading-relaxed sm:text-xl sm:leading-relaxed">
          <h2 id={`${id}-title`} className="font-display text-5xl leading-none font-bold text-balance uppercase sm:text-7xl">
            {t(`${id}.title`)}
          </h2>
          {children}
        </div>
      </div>
      {aside && <div className="mt-12">{aside}</div>}
    </section>
  );
}
