import { Button } from "@ironrune/ui/components/button";
import { getTranslations } from "next-intl/server";

export default async function HomePage() {
  const t = await getTranslations();

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">{t("Metadata.title")}</h1>
      <p className="max-w-md text-lg text-muted-foreground">{t("Home.tagline")}</p>
      <Button size="lg">{t("Home.cta")}</Button>
    </main>
  );
}
