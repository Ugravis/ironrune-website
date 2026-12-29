import type { Enemy } from "@ironrune/shared";
import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { withBasePath } from "@/env";
import { Link } from "@/i18n/navigation";
import { BESTIARY, thumbnail } from "@/lib/bestiary";

/** Enemy of a level, picture and name only: links to its bestiary entry once it has a 3D model. */
export async function FoeThumbnail({ enemy }: { enemy: Enemy }) {
  const t = await getTranslations("Foes");
  const entry = BESTIARY.find((e) => e.slug === enemy);

  if (!entry) {
    return (
      <div className="flex h-full flex-col bg-panel">
        <span aria-hidden className="grid aspect-[4/3] place-items-center bg-stage font-display text-6xl font-bold text-foreground/15">
          ?
        </span>
        <span className="flex-1 border-t-4 border-border p-3 font-display text-lg leading-tight font-bold text-muted-foreground uppercase">{t(enemy)}</span>
      </div>
    );
  }

  return (
    <Link href={`/bestiary#${enemy}`} className="group flex h-full flex-col bg-panel">
      <span className="block overflow-hidden bg-stage">
        <Image
          src={withBasePath(thumbnail(entry))}
          alt=""
          width={560}
          height={420}
          sizes="(min-width: 64rem) 12rem, (min-width: 40rem) 33vw, 50vw"
          className="w-full transition-transform duration-300 group-hover:scale-105"
        />
      </span>
      <span className="flex-1 border-t-4 border-primary p-3 font-display text-lg leading-tight font-bold uppercase transition-colors group-hover:text-primary">{t(enemy)}</span>
    </Link>
  );
}
