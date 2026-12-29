import { getTranslations } from "next-intl/server";
import { CombatArena } from "@/components/three/combat/combat-arena";
import type { BestiaryEntry as Entry } from "@/lib/bestiary";
import { getArenaProps, getPicker } from "./arena-data";
import { RatingBar } from "./rating-bar";

/** Enemies stand slightly turned; bosses face the visitor. */
const QUARTER_TURN = 0.6;

/** Full bestiary entry: interactive model on the left, lore and stats on the right. */
export async function BestiaryEntry({ entry, index }: { entry: Entry; index: number }) {
  const [t, arena, picker] = await Promise.all([getTranslations(), getArenaProps([entry]), getPicker(entry)]);

  return (
    <article id={entry.slug} className="grid scroll-mt-24 gap-8 lg:grid-cols-2">
      <div className={`bg-stage p-6 ${index % 2 ? "lg:order-2" : ""} [clip-path:polygon(0_0,100%_0,100%_94%,90%_100%,0_100%)]`}>
        <CombatArena
          {...arena}
          mode="revive"
          turn={index % 2 ? -QUARTER_TURN : QUARTER_TURN}
          picker={picker}
          pickerLabel={t("Bestiary.animations")}
          className="aspect-square w-full"
        />
        <p className="mt-3 text-center text-sm text-muted-foreground">
          {t("Bestiary.fight")} {t("Bestiary.hint")}
        </p>
      </div>
      <div className="flex flex-col justify-center gap-6">
        <p className="font-display text-sm tracking-[0.3em] text-primary uppercase">
          N° {String(index + 1).padStart(2, "0")}
           · {t(`Bestiary.tiers.${entry.tier}`)}
        </p>
        <h3 className="font-display text-5xl leading-none font-bold uppercase sm:text-6xl">{t(`Foes.${entry.slug}`)}</h3>
        <p className="text-lg">{t(`Bestiary.entries.${entry.slug}.lore`)}</p>
        <div className="border-l-4 border-primary pl-4">
          <h4 className="font-display text-sm tracking-[0.2em] uppercase">{t("Bestiary.attack")}</h4>
          <p className="text-muted-foreground">{t(`Bestiary.entries.${entry.slug}.attack`)}</p>
        </div>
        <dl className="flex flex-col gap-3">
          <RatingBar label={t("Bestiary.health")} value={entry.ratings.health} />
          <RatingBar label={t("Bestiary.speed")} value={entry.ratings.speed} />
          <RatingBar label={t("Bestiary.numbers")} value={entry.ratings.numbers} />
        </dl>
      </div>
    </article>
  );
}
