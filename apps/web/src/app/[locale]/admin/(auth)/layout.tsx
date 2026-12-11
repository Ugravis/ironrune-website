import { ShieldIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default async function AdminAuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("Nav");

  return (
    <main className="relative flex flex-1 items-center justify-center px-4 py-16">
      <ThemeToggle label={t("theme")} className="absolute top-4 right-4" />
      <div className="flex w-full max-w-sm flex-col items-center gap-6">
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <ShieldIcon aria-hidden className="size-5" />
        </span>
        {children}
      </div>
    </main>
  );
}
