import { useTranslations } from "next-intl";
import { Logo } from "@/components/brand/logo";
import { NotFoundView } from "@/components/layout/not-found-view";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations();

  return (
    <main className="flex flex-1 flex-col">
      <NotFoundView
        title={t("NotFound.title")}
        text={t("NotFound.text")}
        links={[
          { href: "/", label: t("NotFound.back"), primary: true },
          { href: "/leaderboard", label: t("Nav.leaderboard") },
        ]}
      >
        <Link href="/" aria-label={t("Nav.home")} className="relative">
          <Logo alt={t("Metadata.title")} className="w-24" />
        </Link>
      </NotFoundView>
    </main>
  );
}
