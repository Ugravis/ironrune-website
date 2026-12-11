import { AUTHORS } from "@/lib/project";

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("");
}

function LinkedinIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4 fill-current">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
    </svg>
  );
}

/** Team members as monogram cards linking to their LinkedIn; `compact` for the home page. */
export function MemberList({ label, compact = false }: { label: (name: string) => string; compact?: boolean }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-3">
      {AUTHORS.map(({ name, url }, i) => (
        <li key={name}>
          <a href={url} target="_blank" rel="noopener" className="group flex flex-col bg-panel">
            {/* Monogram on a dark plate, the pole colour alternating like the levels. */}
            <div className={`relative grid place-items-center overflow-hidden bg-ink ${compact ? "aspect-[2/1]" : "aspect-[4/3]"}`}>
              <span aria-hidden className={`absolute inset-y-0 -left-6 w-1/3 -skew-x-12 ${i % 2 ? "bg-ice/15" : "bg-primary/30"}`} />
              <span
                aria-hidden
                className={`relative font-display font-bold tracking-widest text-ink-foreground transition-transform group-hover:scale-105 ${compact ? "text-6xl" : "text-8xl"}`}
              >
                {initials(name)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 border-t-4 border-primary p-5">
              <span className="font-display text-2xl font-bold uppercase">{name}</span>
              <span className="text-muted-foreground group-hover:text-primary">
                <LinkedinIcon />
                <span className="sr-only">{label(name)}</span>
              </span>
            </div>
          </a>
        </li>
      ))}
    </ul>
  );
}
