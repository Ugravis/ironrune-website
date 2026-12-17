import type { Enemy } from "@ironrune/shared";
import type messages from "@ironrune/ui/messages/fr.json";
import { type Dungeon, DUNGEONS, LEVEL_DETAILS, type LevelDetails } from "./levels";

/** Clip names in the GLB files, translated under `Bestiary.anims`. */
export type AnimationId = keyof (typeof messages)["Bestiary"]["anims"];

/** A 1-5 rating, shown as a bar. */
export type Rating = 1 | 2 | 3 | 4 | 5;

export interface BestiaryEntry {
  /** Also the key in the `Foes` and `Bestiary.entries` messages. */
  slug: Exclude<Enemy, "intervention">;
  /** GLB built from the game's sources by `apps/web/scripts/convert-models.py`. */
  model: `/models/${string}.glb`;
  /** Clip for previews; the others are listed in `animations`. */
  idle: AnimationId;
  /** Looping clip used while the enemy roams in a fight. */
  walk: AnimationId;
  /** One-shot clips it uses at random in a fight. */
  attacks: readonly AnimationId[];
  animations: readonly AnimationId[];
  /** Strength within its level. Missing: not set by the game team. */
  tier?: "basic" | "intermediate" | "strong";
  ratings: { health: Rating; speed: Rating; numbers: Rating };
}

/** Enemies with a 3D model, in display order. Add new ones here, and to their level in `LEVEL_DETAILS`. */
export const BESTIARY: readonly BestiaryEntry[] = [
  {
    slug: "miner",
    model: "/models/DrillBot.glb",
    idle: "Idle",
    walk: "Move",
    attacks: ["Attack_Drill"],
    animations: ["Idle", "Move", "Attack_Drill", "Death"],
    tier: "basic",
    ratings: { health: 2, speed: 2, numbers: 4 },
  },
  {
    slug: "miner_claw",
    model: "/models/ClawBot.glb",
    idle: "Idle",
    walk: "Move",
    attacks: ["Attack_Grab"],
    animations: ["Idle", "Move", "Attack_Grab", "Death"],
    tier: "basic",
    ratings: { health: 2, speed: 2, numbers: 4 },
  },
  {
    slug: "surveillance",
    model: "/models/TripodBot.glb",
    idle: "Idle",
    walk: "Move",
    attacks: ["Attack_Cannon"],
    animations: ["Idle", "Move", "Attack_Cannon", "Death"],
    tier: "intermediate",
    ratings: { health: 3, speed: 3, numbers: 3 },
  },
  {
    slug: "cutter",
    model: "/models/SawBot.glb",
    idle: "Idle",
    walk: "Move",
    attacks: ["Attack_Saw", "Attack_Slam"],
    animations: ["Idle", "Move", "Attack_Saw", "Attack_Slam", "Death"],
    tier: "strong",
    ratings: { health: 4, speed: 2, numbers: 1 },
  },
  {
    slug: "forger",
    model: "/models/Forgeur.glb",
    idle: "Idle",
    walk: "Walk",
    attacks: ["Attack_Slam", "Attack_Sweep"],
    animations: ["Idle", "Walk", "Attack_Slam", "Attack_Sweep", "Death"],
    ratings: { health: 4, speed: 2, numbers: 2 },
  },
  {
    slug: "carrier",
    model: "/models/CargoBot.glb",
    idle: "Idle",
    walk: "Move",
    attacks: ["Charge", "Lift"],
    animations: ["Idle", "Move", "Charge", "Lift", "Death"],
    ratings: { health: 1, speed: 3, numbers: 5 },
  },
  {
    slug: "crusher",
    model: "/models/ShredderBot.glb",
    idle: "Idle",
    walk: "Move",
    attacks: ["Attack_Shred"],
    animations: ["Idle", "Move", "Attack_Shred", "Death"],
    ratings: { health: 3, speed: 2, numbers: 3 },
  },
  {
    slug: "founder",
    model: "/models/ForgeGolem.glb",
    idle: "Idle_Walk",
    walk: "Idle_Walk",
    attacks: ["Attack_Punch", "Attack_Slam"],
    animations: ["Idle_Walk", "Chase", "Attack_Punch", "Attack_Slam", "Death"],
    ratings: { health: 5, speed: 1, numbers: 1 },
  },
  {
    slug: "guardian_light",
    model: "/models/GardienLight.glb",
    idle: "Idle",
    walk: "Walk",
    attacks: ["Attack_Shoot"],
    animations: ["Idle", "Walk", "Attack_Shoot", "Death"],
    tier: "intermediate",
    ratings: { health: 2, speed: 4, numbers: 4 },
  },
  {
    slug: "guardian_heavy",
    model: "/models/GardienHeavy.glb",
    idle: "Idle",
    walk: "Walk",
    attacks: ["Attack_Laser", "Attack_Slash"],
    animations: ["Idle", "Walk", "Attack_Laser", "Attack_Slash", "Death"],
    tier: "intermediate",
    ratings: { health: 4, speed: 2, numbers: 2 },
  },
];

/** Hit points in the website's click fights, scaled on the health rating. */
export function maxHp(entry: BestiaryEntry) {
  return 80 + entry.ratings.health * 80;
}

export interface LevelFoes {
  level: Dungeon;
  /** `entry` is missing while the enemy has no 3D model. */
  foes: { slug: Enemy; entry?: BestiaryEntry }[];
}

/** Enemies grouped by level, following `LEVEL_DETAILS`. Levels with none yet are left out. */
export const FOES_BY_LEVEL: readonly LevelFoes[] = DUNGEONS.map((level) => {
  const { enemies }: LevelDetails = LEVEL_DETAILS[level];
  return { level, foes: enemies.map((slug) => ({ slug, entry: BESTIARY.find((e) => e.slug === slug) })) };
}).filter(({ foes }) => foes.length > 0);
