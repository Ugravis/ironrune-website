import { Toaster } from "@ironrune/ui/components/sonner";
import { TooltipProvider } from "@ironrune/ui/components/tooltip";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: { default: t("Admin.metaTitle"), template: `%s · ${t("Admin.metaTitle")} · ${t("Metadata.title")}` },
    robots: { index: false, follow: false },
  };
}

export default function AdminLayout({ children }: LayoutProps<"/[locale]/admin">) {
  return (
    <TooltipProvider delayDuration={0}>
      {children}
      <Toaster position="bottom-right" />
    </TooltipProvider>
  );
}
