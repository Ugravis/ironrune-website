import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { LORE_LINKS } from "@/lib/lore";

type LoreKey = Parameters<Awaited<ReturnType<typeof getTranslations<"Lore">>>["rich"]>[0];

const TAGS = Object.fromEntries(
  Object.entries(LORE_LINKS).map(([tag, href]) => [
    tag,
    (chunks: ReactNode) => (
      <Link
        href={href}
        className="font-semibold underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:bg-primary hover:text-primary-foreground"
      >
        {chunks}
      </Link>
    ),
  ]),
);

/** Story paragraph: places and creatures named in it link to their page. */
export async function LoreText({ id, className }: { id: LoreKey; className?: string }) {
  const t = await getTranslations("Lore");
  return <p className={className}>{t.rich(id, TAGS)}</p>;
}
