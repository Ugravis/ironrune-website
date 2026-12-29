import Image from "next/image";
import { withBasePath } from "@/env";
import { Link } from "@/i18n/navigation";
import { thumbnail } from "@/lib/bestiary";
import type { BossEntry } from "@/lib/bosses";

const boxClass = "aspect-[4/3] w-36 shrink-0 bg-stage sm:w-44";

/** Picture of a level's boss, or a placeholder until it has a 3D model. */
export function BossThumbnail({ boss }: { boss?: BossEntry }) {
  if (!boss) {
    return (
      <span aria-hidden className={`grid place-items-center font-display text-6xl font-bold text-foreground/15 ${boxClass}`}>
        ?
      </span>
    );
  }

  // Same target as the text link next to it, which is the one exposed to keyboards and screen readers.
  return (
    <Link href={`/bestiary#${boss.slug}`} aria-hidden tabIndex={-1} className={`group block overflow-hidden ${boxClass}`}>
      <Image
        src={withBasePath(thumbnail(boss))}
        alt=""
        width={560}
        height={420}
        sizes="11rem"
        className="size-full object-contain transition-transform duration-300 group-hover:scale-105"
      />
    </Link>
  );
}
