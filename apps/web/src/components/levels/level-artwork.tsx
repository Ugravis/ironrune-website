import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { withBasePath } from "@/env";
import { type Dungeon, LEVEL_DETAILS, type LevelDetails } from "@/lib/levels";

/** 16:9 picture of a level, or a dark numbered placeholder until it is drawn. */
export async function LevelArtwork({ level, number }: { level: Dungeon; number: string }) {
  const t = await getTranslations("LevelsPage");
  const { image }: LevelDetails = LEVEL_DETAILS[level];

  return (
    <div className="relative aspect-video overflow-hidden bg-ink text-ink-foreground [clip-path:polygon(0_0,100%_0,100%_90%,94%_100%,0_100%)]">
      {image ? (
        <Image
          src={withBasePath(image)}
          alt={t(`levels.${level}.imageAlt`)}
          fill
          preload={number === "01"}
          sizes="(min-width: 72rem) 70rem, 100vw"
          className="object-cover"
        />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-2 sm:gap-4">
          <span aria-hidden className="font-display text-8xl leading-none font-bold text-ink-foreground/15 sm:text-[12rem]">
            {number}
          </span>
          <p className="font-display text-sm tracking-[0.3em] text-ink-foreground/60 uppercase">{t("imageSoon")}</p>
        </div>
      )}
    </div>
  );
}
