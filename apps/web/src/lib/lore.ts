import { type Boss, BOSSES, ENEMIES, type Enemy } from "@ironrune/shared";
import { ALL_FOES } from "./bestiary";
import { type Dungeon, DUNGEONS, LEVEL_DETAILS, type LevelDetails } from "./levels";

/** Chapters with a heading, in story order (keys of the `Lore` messages and page anchors). */
export const CHAPTERS = ["ancients", "pact", "corrosion", "industry", "hero", "end"] as const;
export type Chapter = (typeof CHAPTERS)[number];

/** The dungeons corrupted by a Pillar. */
export const PILLAR_LEVELS = ["mine", "lab", "forge"] as const satisfies readonly Dungeon[];

/** Bestiary entry of a foe or, until it has a 3D model, the level where it lives. */
export function foeHref(slug: Enemy | Boss) {
  if (ALL_FOES.some((foe) => foe.slug === slug)) return `/bestiary#${slug}`;
  const level = DUNGEONS.find((id) => {
    const { enemies, boss }: LevelDetails = LEVEL_DETAILS[id];
    return boss === slug || enemies.some((enemy) => enemy === slug);
  });
  return level ? `/levels#${level}` : "/levels";
}

/** Page behind each tag allowed in the `Lore` messages, such as `<mine>…</mine>`. */
export const LORE_LINKS: Record<string, string> = {
  lobby: "/play",
  leaderboard: "/leaderboard",
  ...Object.fromEntries(DUNGEONS.map((level) => [level, `/levels#${level}`])),
  ...Object.fromEntries([...ENEMIES, ...BOSSES].map((slug) => [slug, foeHref(slug)])),
};
