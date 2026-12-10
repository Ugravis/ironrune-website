import { type Level, LEVELS } from "@ironrune/shared";

export type Dungeon = Exclude<Level, "lobby">;

/** Every level but the lobby (a tutorial with no score of its own). */
export const DUNGEONS = LEVELS.filter((level): level is Dungeon => level !== "lobby");
