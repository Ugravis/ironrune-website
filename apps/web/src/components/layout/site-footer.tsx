import { getTranslations } from "next-intl/server";

const SPARKLY_URL = "https://sparkly.lbalocchi.fr";

export async function SiteFooter() {
  const t = await getTranslations("Footer");

  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:justify-between">
        <p>{t("project")}</p>
        <a href={SPARKLY_URL} target="_blank" rel="noopener" className="hover:text-foreground">
          {t("sparkly")}
        </a>
      </div>
    </footer>
  );
}
