import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";

/**
 * Lost-page screen: a "404" pulled apart like two magnet poles (red and ice),
 * then the message and the ways back.
 */
export function NotFoundView({
  code = "404",
  title,
  text,
  links,
  children,
}: {
  code?: string;
  title: ReactNode;
  text: ReactNode;
  links: { href: string; label: string; primary?: boolean }[];
  children?: ReactNode;
}) {
  return (
    <section className="relative flex flex-1 flex-col items-center justify-center gap-6 overflow-hidden bg-ink px-4 py-24 text-center text-ink-foreground">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,oklch(0.5_0.19_25/0.25),transparent_60%)]" />
      {children}
      <p
        aria-hidden
        className="relative font-display text-[9rem] leading-none font-bold select-none [text-shadow:-0.06em_0_0_var(--primary),0.06em_0_0_var(--ice)] sm:text-[14rem]"
      >
        {code}
      </p>
      <h1 className="relative font-display text-4xl font-bold uppercase sm:text-5xl">{title}</h1>
      <p className="relative max-w-md text-lg text-ink-foreground/70">{text}</p>
      <div className="relative flex flex-wrap justify-center gap-4">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={
              link.primary
                ? "-skew-x-12 bg-primary px-8 py-3 font-display text-lg font-bold tracking-[0.2em] text-primary-foreground uppercase hover:bg-ink-foreground hover:text-ink"
                : "-skew-x-12 border-2 border-ink-foreground px-8 py-3 font-display text-lg tracking-[0.2em] uppercase hover:bg-ink-foreground hover:text-ink"
            }
          >
            <span className="inline-block skew-x-12">{link.label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
