import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function SessionNotFound() {
  const t = useTranslations("Session");

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">{t("notFoundTitle")}</h1>
      <p className="text-muted-foreground">{t("notFoundText")}</p>
      <Link href="/leaderboard" className="text-sm underline">
        {t("backToLeaderboard")}
      </Link>
    </div>
  );
}
