import type { Level } from "@ironrune/shared";
import type messages from "@ironrune/ui/messages/fr.json";

/** Clip names in the GLB files, translated under `Bestiary.anims`. */
export type AnimationId = keyof (typeof messages)["Bestiary"]["anims"];

/** A 1-5 rating, shown as a bar. */
export type Rating = 1 | 2 | 3 | 4 | 5;

export interface BestiaryEntry {
  /** Also the key in the `Foes` and `Bestiary.entries` messages. */
  slug: "forger" | "carrier" | "crusher" | "founder";
  /** GLB built from the game's sources by `apps/web/scripts/convert-models.py`. */
  model: `/models/${string}.glb`;
  /** Clip for previews; the others are listed in `animations`. */
  idle: AnimationId;
  /** Looping clip used while the enemy roams in a fight. */
  walk: AnimationId;
  /** One-shot clips it uses at random in a fight. */
  attacks: readonly AnimationId[];
  animations: readonly AnimationId[];
  levels: readonly Exclude<Level, "lobby">[];
  ratings: { health: Rating; speed: Rating; numbers: Rating };
}

/** Enemies with a 3D model, in display order. Add new ones here. */
export const BESTIARY: readonly BestiaryEntry[] = [
  {
    slug: "forger",
    model: "/models/Forgeur.glb",
    idle: "Idle",
    walk: "Walk",
    attacks: ["Attack_Slam", "Attack_Sweep"],
    animations: ["Idle", "Walk", "Attack_Slam", "Attack_Sweep", "Death"],
    levels: ["forge"],
    ratings: { health: 4, speed: 2, numbers: 2 },
  },
  {
    slug: "carrier",
    model: "/models/CargoBot.glb",
    idle: "Idle",
    walk: "Move",
    attacks: ["Charge", "Lift"],
    animations: ["Idle", "Move", "Charge", "Lift", "Death"],
    levels: ["forge"],
    ratings: { health: 1, speed: 3, numbers: 5 },
  },
  {
    slug: "crusher",
    model: "/models/ShredderBot.glb",
    idle: "Idle",
    walk: "Move",
    attacks: ["Attack_Shred"],
    animations: ["Idle", "Move", "Attack_Shred", "Death"],
    levels: ["forge"],
    ratings: { health: 3, speed: 2, numbers: 3 },
  },
  {
    slug: "founder",
    model: "/models/ForgeGolem.glb",
    idle: "Idle_Walk",
    walk: "Idle_Walk",
    attacks: ["Attack_Punch", "Attack_Slam"],
    animations: ["Idle_Walk", "Chase", "Attack_Punch", "Attack_Slam", "Death"],
    levels: ["forge"],
    ratings: { health: 5, speed: 1, numbers: 1 },
  },
];

/** Hit points in the website's click fights, scaled on the health rating. */
export function maxHp(entry: BestiaryEntry) {
  return 80 + entry.ratings.health * 80;
}

/**
 * Placeholder cards for enemies whose models are not exported yet.
 * TODO: remove each one once it gets a real entry in BESTIARY.
 */
export const UPCOMING_FOES = ["surveillance", "miner", "intervention", "guardian_light"] as const;
