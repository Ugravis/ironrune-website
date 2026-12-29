import { cn } from "@ironrune/ui/lib/utils";
import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { withBasePath } from "@/env";
import { Link } from "@/i18n/navigation";
import { FOES_BY_LEVEL, thumbnail } from "@/lib/bestiary";
import { PILLAR_LEVELS } from "@/lib/lore";
import { LoreText } from "./lore-text";

/** The three sites, each with its story and the machines that guard it. */
export async function Industries() {
  const t = await getTranslations();

  return (
    <div className="flex flex-col">
      {PILLAR_LEVELS.map((level) => {
        const foes = FOES_BY_LEVEL.find((group) => group.level === level)?.foes.flatMap(({ entry }) => entry ?? []) ?? [];
        return (
          <article key={level} className="grid items-center gap-x-12 gap-y-6 border-t border-foreground/20 py-8 lg:grid-cols-2">
            <div className="flex flex-col gap-3">
              <h3 className="font-display text-3xl leading-none font-bold uppercase sm:text-4xl">
                <Link href={`/levels#${level}`} className="transition-colors hover:text-primary">
                  {t(`Levels.${level}`)} <span aria-hidden className="text-primary">→</span>
                </Link>
              </h3>
              <LoreText id={`industry.${level}`} className="text-lg" />
            </div>
            <ul aria-label={t("Lore.industry.guards", { level: t(`Levels.${level}`) })} className={cn("grid gap-2", foes.length % 3 === 0 ? "grid-cols-3" : "grid-cols-2")}>
              {foes.map((foe) => (
                <li key={foe.slug}>
                  <Link href={`/bestiary#${foe.slug}`} className="group block bg-stage outline-2 outline-transparent transition-colors hover:outline-primary">
                    <Image
                      src={withBasePath(thumbnail(foe))}
                      alt={t(`Foes.${foe.slug}`)}
                      width={560}
                      height={420}
                      sizes="(min-width: 64rem) 17rem, 50vw"
                      className="w-full transition-transform duration-300 group-hover:scale-105"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </article>
        );
      })}
    </div>
  );
}
