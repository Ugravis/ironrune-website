import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { getSiteFeatures } from "@/lib/api";

/** Shows the review form unless the admin closed reviews (`site.reviews.enabled`). */
export async function ReviewFormGate({ children }: { children: ReactNode }) {
  const [t, features] = await Promise.all([getTranslations("Reviews"), getSiteFeatures()]);
  if (features?.reviews === false) return <p className="text-sm text-muted-foreground">{t("closed")}</p>;
  return children;
}
