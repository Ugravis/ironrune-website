import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/logo";

const SPARKLY_URL = "https://sparkly.lbalocchi.fr";

export async function SiteFooter() {
  const [t, tm] = await Promise.all([getTranslations("Footer"), getTranslations("Metadata")]);

  return (
    <footer className="mt-16 bg-foreground text-background [clip-path:polygon(0_2.5rem,100%_0,100%_100%,0_100%)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pt-16 pb-10 sm:flex-row sm:items-end sm:justify-between">
        <Logo alt={tm("title")} className="w-28" />
        <div className="flex flex-col gap-1 text-sm text-background/60 sm:items-end">
          <p>{t("project")}</p>
          <a href={SPARKLY_URL} target="_blank" rel="noopener" className="hover:text-background">
            {t("sparkly")}
          </a>
        </div>
      </div>
    </footer>
  );
}
