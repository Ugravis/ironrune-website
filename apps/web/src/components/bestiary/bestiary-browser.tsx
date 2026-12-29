"use client";

import { cn } from "@ironrune/ui/lib/utils";
import { LayoutGridIcon, Rows3Icon } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { SectionTitle } from "@/components/layout/page-header";
import { withBasePath } from "@/env";
import type { Dungeon } from "@/lib/levels";
import { BossTag } from "./boss-tag";

/** From the weakest to the strongest. */
const RANKS = ["basic", "intermediate", "strong", "boss"] as const;
export type Rank = (typeof RANKS)[number];

const SORTS = ["level", "danger", "health", "name"] as const;
type Sort = (typeof SORTS)[number];

export interface BrowserFoe {
  slug: string;
  name: string;
  level: Dungeon;
  rank: Rank;
  maxHp: number;
  thumbnail: string;
  /** Full entry, rendered on the server. */
  entry: ReactNode;
}

export interface BrowserLevel {
  id: Dungeon;
  name: string;
  /** "Level 01" */
  number: string;
}

const COMPARE: Record<Exclude<Sort, "level">, (a: BrowserFoe, b: BrowserFoe) => number> = {
  danger: (a, b) => RANKS.indexOf(b.rank) - RANKS.indexOf(a.rank) || b.maxHp - a.maxHp,
  health: (a, b) => b.maxHp - a.maxHp,
  name: (a, b) => a.name.localeCompare(b.name),
};

const CONTAINER = "mx-auto w-full max-w-6xl px-4";

/** One line of pills, a single one active. */
function Pills<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="w-full font-display text-sm tracking-[0.2em] text-muted-foreground uppercase sm:w-20">{label}</span>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={option.id === value}
          onClick={() => onChange(option.id)}
          className={cn(
            "-skew-x-12 border px-3 py-1 font-display text-sm tracking-[0.15em] uppercase transition-colors",
            option.id === value ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 text-foreground/80 hover:border-foreground",
          )}
        >
          <span className="inline-block skew-x-12">{option.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Small card of the compact view: a picture instead of a live 3D model. */
function CompactCard({ foe, levelName, onOpen }: { foe: BrowserFoe; levelName: string; onOpen: () => void }) {
  const t = useTranslations();
  const boss = foe.rank === "boss";

  return (
    <button type="button" onClick={onOpen} className={cn("group flex h-full w-full flex-col bg-panel text-left", boss && "border-4 border-primary")}>
      <span className="relative block aspect-[4/3] w-full bg-stage">
        <Image src={withBasePath(foe.thumbnail)} alt="" fill sizes="(min-width: 64rem) 17rem, 50vw" className="object-contain p-3 transition-transform group-hover:scale-105" />
        {boss && <BossTag className="absolute top-3 left-4 px-3 py-0.5 text-xs">{t("LevelsPage.boss")}</BossTag>}
      </span>
      <span className={cn("flex w-full flex-1 flex-col gap-1 border-t-4 p-3 sm:p-4", boss ? "border-primary" : "border-border")}>
        <span className="font-display text-xl leading-tight font-bold uppercase transition-colors group-hover:text-primary">{foe.name}</span>
        <span className="text-sm text-muted-foreground">{boss ? levelName : `${levelName} · ${t(`Bestiary.tiers.${foe.rank as Exclude<Rank, "boss">}`)}`}</span>
      </span>
    </button>
  );
}

/** Bestiary with its filters, sort order and detailed or compact view. */
export function BestiaryBrowser({ foes, levels }: { foes: BrowserFoe[]; levels: BrowserLevel[] }) {
  const t = useTranslations();
  const [level, setLevel] = useState<Dungeon | "all">("all");
  const [rank, setRank] = useState<Rank | "all">("all");
  const [sort, setSort] = useState<Sort>("level");
  const [compact, setCompact] = useState(false);

  // Opening a compact card switches to the detailed view, then scrolls once it is there.
  const target = useRef<string | null>(null);
  useEffect(() => {
    if (compact || !target.current) return;
    document.getElementById(target.current)?.scrollIntoView();
    target.current = null;
  }, [compact]);
  const open = (slug: string) => {
    target.current = slug;
    setCompact(false);
  };

  const shown = foes.filter((foe) => (level === "all" || foe.level === level) && (rank === "all" || foe.rank === rank));
  // `foes` comes in level order. Other orders mix levels, so they have no level headings.
  const groups =
    sort === "level"
      ? levels.map((l) => ({ level: l, foes: shown.filter((foe) => foe.level === l.id) })).filter((group) => group.foes.length > 0)
      : [{ level: null, foes: shown.toSorted(COMPARE[sort]) }];
  const levelName = (id: Dungeon) => levels.find((l) => l.id === id)?.name ?? "";

  const views = [
    { compact: false, label: t("Bestiary.browse.detailed"), Icon: Rows3Icon },
    { compact: true, label: t("Bestiary.browse.compact"), Icon: LayoutGridIcon },
  ];

  return (
    <>
      <div className={cn(CONTAINER, "flex flex-col gap-4")}>
        <Pills
          label={t("Bestiary.browse.level")}
          value={level}
          onChange={setLevel}
          options={[{ id: "all", label: t("Bestiary.browse.all") }, ...levels.map(({ id, name }) => ({ id, label: name }))]}
        />
        <Pills
          label={t("Bestiary.browse.rank")}
          value={rank}
          onChange={setRank}
          options={[{ id: "all", label: t("Bestiary.browse.all") }, ...RANKS.map((id) => ({ id, label: t(`Bestiary.browse.ranks.${id}`) }))]}
        />
        <Pills label={t("Bestiary.browse.sort")} value={sort} onChange={setSort} options={SORTS.map((id) => ({ id, label: t(`Bestiary.browse.sorts.${id}`) }))} />
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
          <p aria-live="polite" className="text-muted-foreground">
            {t("Bestiary.browse.count", { count: shown.length })}
          </p>
          <div role="group" aria-label={t("Bestiary.browse.view")} className="flex">
            {views.map(({ compact: value, label, Icon }) => (
              <button
                key={label}
                type="button"
                aria-pressed={compact === value}
                onClick={() => setCompact(value)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 font-display text-sm tracking-[0.15em] uppercase transition-colors",
                  compact === value ? "bg-foreground text-background" : "bg-panel text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon aria-hidden className="size-4" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {shown.length === 0 && (
        <div className={CONTAINER}>
          <p className="bg-panel p-6 text-muted-foreground">{t("Bestiary.browse.empty")}</p>
        </div>
      )}

      {groups.map(({ level: heading, foes: list }) => (
        <section key={heading?.id ?? sort} id={heading?.id} className={cn("flex scroll-mt-24 flex-col", compact ? "gap-0" : "gap-14")}>
          {heading && (
            <div className={CONTAINER}>
              <p className="mb-2 font-display text-sm tracking-[0.3em] text-primary uppercase">{heading.number}</p>
              <SectionTitle>{heading.name}</SectionTitle>
            </div>
          )}
          {compact ? (
            <ul className={cn(CONTAINER, "grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4")}>
              {list.map((foe) => (
                <li key={foe.slug}>
                  <CompactCard foe={foe} levelName={levelName(foe.level)} onOpen={() => open(foe.slug)} />
                </li>
              ))}
            </ul>
          ) : (
            // Bosses span the whole page.
            list.map((foe) => (
              <div key={foe.slug} className={foe.rank === "boss" ? "w-full" : CONTAINER}>
                {foe.entry}
              </div>
            ))
          )}
        </section>
      ))}
    </>
  );
}
