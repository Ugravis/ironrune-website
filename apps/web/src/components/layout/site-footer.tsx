import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/logo";
import { Link } from "@/i18n/navigation";
import pkg from "../../../package.json";

const SPARKLY_URL = "https://sparkly.lbalocchi.fr/p/ironrune";
const GITHUB_URL = "https://github.com/Ugravis/ironrune-website";
const MMI_URL =
  "https://www.univ-reims.fr/iut-troyes/formations/b.u.t./metiers-du-multimedia-et-de-l-internet/b.u.t.-mmi,27547,45068.html";
const AUTHORS = [
  { name: "Valentin Babic", url: "https://www.linkedin.com/in/valentin-babic/" },
  { name: "Etan Laurent", url: "https://www.linkedin.com/in/etan-laurent-1992ab332/" },
  { name: "Ulysse Pennetier", url: "https://www.linkedin.com/in/ulysse-pennetier/" },
] as const;
const PAGES = ["play", "bestiary", "leaderboard", "stats", "reviews"] as const;

const linkClass = "text-background/70 transition-colors hover:text-background";
const headingClass = "mb-4 font-display text-xs tracking-[0.25em] text-primary uppercase";

function GithubIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4 fill-current">
      <path d="M12 .5A11.5 11.5 0 0 0 .5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

export async function SiteFooter() {
  const [t, tm, tn] = await Promise.all([
    getTranslations("Footer"),
    getTranslations("Metadata"),
    getTranslations("Nav"),
  ]);

  return (
    <footer className="mt-16 bg-foreground text-background [clip-path:polygon(0_2.5rem,100%_0,100%_100%,0_100%)]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-20 pb-12 sm:grid-cols-2 lg:flex lg:gap-16">
        <div className="flex flex-col gap-4 sm:col-span-2 lg:mr-auto lg:max-w-xs">
          <Logo alt={tm("title")} className="w-28" />
          <p className="text-sm text-background/60">{t("tagline")}</p>
        </div>

        <nav aria-label={t("pages")}>
          <h2 className={headingClass}>{t("pages")}</h2>
          <ul className="flex flex-col gap-2.5 text-sm">
            <li>
              <Link href="/" className={linkClass}>
                {tn("home")}
              </Link>
            </li>
            {PAGES.map((key) => (
              <li key={key}>
                <Link href={`/${key}`} className={linkClass}>
                  {key === "play" ? t("play") : tn(key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className={headingClass}>{t("project")}</h2>
          <ul className="flex flex-col gap-2.5 text-sm">
            <li>
              <a href={SPARKLY_URL} target="_blank" rel="noopener" className={linkClass}>
                {t("sparkly")}
              </a>
            </li>
            <li>
              <a href={MMI_URL} target="_blank" rel="noopener" className={linkClass}>
                {t("mmi")}
              </a>
            </li>
            <li>
              <a href={GITHUB_URL} target="_blank" rel="noopener" className={`${linkClass} inline-flex items-center gap-2`}>
                <GithubIcon />
                {t("github")}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h2 className={headingClass}>{t("team")}</h2>
          <ul className="flex flex-col gap-2.5 text-sm">
            {AUTHORS.map(({ name, url }) => (
              <li key={name}>
                <a href={url} target="_blank" rel="noopener" className={linkClass}>
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-background/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-background/50 sm:flex-row sm:items-center sm:justify-between">
          <p>{t("arcade")}</p>
          <p>{t("version", { version: pkg.version })}</p>
        </div>
      </div>
    </footer>
  );
}
