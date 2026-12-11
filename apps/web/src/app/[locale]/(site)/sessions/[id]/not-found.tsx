import { useTranslations } from "next-intl";
import { NotFoundView } from "@/components/layout/not-found-view";

export default function SessionNotFound() {
  const t = useTranslations();

  return (
    <NotFoundView
      title={t("Session.notFoundTitle")}
      text={t("Session.notFoundText")}
      links={[
        { href: "/leaderboard", label: t("Session.backToLeaderboard"), primary: true },
        { href: "/", label: t("NotFound.back") },
      ]}
    />
  );
}
