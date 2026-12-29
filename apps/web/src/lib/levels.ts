import { type Boss, type Enemy, type Level, LEVELS } from "@ironrune/shared";

export type Dungeon = Exclude<Level, "lobby">;

/** Every level but the lobby (a tutorial with no score of its own). */
export const DUNGEONS = LEVELS.filter((level): level is Dungeon => level !== "lobby");

export interface LevelDetails {
  /** 16:9 artwork in `public/`. TODO: add the missing ones, a placeholder shows meanwhile. */
  image?: `/levels/${string}.webp`;
  /** Regular enemies, in display order. Empty: not revealed yet. */
  enemies: readonly Enemy[];
  /** Missing: not revealed yet. */
  boss?: Boss;
}

/** What the levels page shows for each level. Texts live in the `LevelsPage` messages. */
export const LEVEL_DETAILS = {
  mine: { image: "/levels/mine.webp", enemies: ["miner", "miner_claw", "surveillance", "cutter", "intervention"], boss: "excavator" },
  lab: { enemies: ["watchman", "crawling_hand", "spine", "slicer"], boss: "proto_skormr" },
  forge: {
    enemies: ["forger", "carrier", "crusher", "founder", "guardian_light", "guardian_heavy"],
    boss: "war_robot",
  },
  secret: { enemies: [], boss: "skatkrormr" },
} as const satisfies Record<Dungeon, LevelDetails>;
