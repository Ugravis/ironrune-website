import { getTranslations } from "next-intl/server";
import { DUNGEONS } from "@/lib/levels";

/** The playable levels as slanted cards, alternating magnet poles. */
export async function DungeonList() {
  const t = await getTranslations();

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {DUNGEONS.map((level, i) => (
        <div
          key={level}
          className={`-skew-x-6 border-l-8 ${i % 2 ? "border-primary" : "border-ice"} bg-card p-6 shadow-sm transition-colors hover:bg-foreground hover:text-background`}
        >
          <div className="skew-x-6">
            <p className="font-display text-sm tracking-[0.3em] text-primary">
              {i % 2 ? "S" : "N"} · 0{i + 1}
            </p>
            <h3 className="mt-2 font-display text-3xl font-bold uppercase">{t(`Levels.${level}`)}</h3>
            <p className="mt-2 opacity-80">{t(`Dungeons.${level}`)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
