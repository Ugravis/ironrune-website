import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { withBasePath } from "@/env";
import { Link } from "@/i18n/navigation";
import { thumbnail } from "@/lib/bestiary";
import { BOSS_ENTRIES } from "@/lib/bosses";
import { LEVEL_DETAILS } from "@/lib/levels";
import { foeHref, PILLAR_LEVELS } from "@/lib/lore";

/** The three Pillars side by side, each with the place it corrupts and how it fell. */
export async function Pillars() {
  const t = await getTranslations();

  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {PILLAR_LEVELS.map((level) => {
        const { boss } = LEVEL_DETAILS[level];
        const entry = BOSS_ENTRIES.find(({ slug }) => slug === boss);
        return (
          <li key={level}>
            <Link href={foeHref(boss)} className="group flex h-full flex-col bg-panel">
              <span className="relative block aspect-[4/3] overflow-hidden bg-stage">
                {entry ? (
                  <Image
                    src={withBasePath(thumbnail(entry))}
                    alt=""
                    fill
                    sizes="(min-width: 48rem) 23rem, 100vw"
                    className="object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span aria-hidden className="grid size-full place-items-center font-display text-9xl font-bold text-foreground/15">
                    ?
                  </span>
                )}
              </span>
              <span className="flex flex-1 flex-col gap-2 border-t-4 border-primary p-5">
                <span className="text-sm text-muted-foreground">{t(`Levels.${level}`)}</span>
                <span className="font-display text-3xl leading-none font-bold uppercase transition-colors group-hover:text-primary">{t(`Foes.${boss}`)}</span>
                <span className="flex-1">{t(`Lore.corrosion.pillars.${boss}`)}</span>
                <span className="mt-2 font-display tracking-[0.15em] text-primary uppercase">
                  {entry ? t("Lore.corrosion.see") : t("Lore.corrosion.seeLevel")} →
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
