import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PILLAR_LEVELS } from "@/lib/lore";
import { LoreText } from "./lore-text";

/** The three sites, each with its story. The machines named in it link to the bestiary. */
export async function Industries() {
  const t = await getTranslations("Levels");

  return (
    <div className="flex flex-col">
      {PILLAR_LEVELS.map((level) => (
        <article key={level} className="grid gap-x-12 gap-y-3 border-t border-foreground/20 py-8 lg:grid-cols-2">
          <h3 className="font-display text-3xl leading-none font-bold uppercase sm:text-4xl">
            <Link href={`/levels#${level}`} className="transition-colors hover:text-primary">
              {t(level)} <span aria-hidden className="text-primary">→</span>
            </Link>
          </h3>
          <LoreText id={`industry.${level}`} className="text-lg" />
        </article>
      ))}
    </div>
  );
}
