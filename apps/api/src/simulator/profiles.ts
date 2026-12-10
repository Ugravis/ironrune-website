import type { Ability, Boss, Enemy, Level } from "@ironrune/shared";

export interface LevelProfile {
  durationS: [min: number, max: number];
  /** Probability of dying during one run of this level. */
  deathRate: number;
  enemies: Partial<Record<Enemy, number>>;
  boss: Boss | null;
  zones: string[];
}

// Lab enemies and the mine boss are not named yet in the design doc: placeholders.
export const LEVEL_PROFILES: Record<Level, LevelProfile> = {
  lobby: { durationS: [50, 90], deathRate: 0, enemies: { intervention: 1 }, boss: null, zones: ["tutorial", "plaza"] },
  mine: {
    durationS: [180, 300],
    deathRate: 0.15,
    enemies: { surveillance: 3, miner: 2, intervention: 5 },
    boss: null,
    zones: ["forest_path", "plateau", "dark_forest", "cave_entrance"],
  },
  lab: {
    durationS: [240, 400],
    deathRate: 0.3,
    enemies: { guardian_light: 4, guardian_heavy: 2, intervention: 3 },
    boss: "proto_skormr",
    zones: ["cenote", "ruins", "seal_chamber"],
  },
  forge: {
    durationS: [300, 480],
    deathRate: 0.5,
    enemies: { carrier: 6, crusher: 3, forger: 2, founder: 1, guardian_light: 3, guardian_heavy: 2 },
    boss: "war_robot",
    zones: ["dump", "workshop", "balcony", "storage", "foundry", "garden", "boss_room"],
  },
  secret: {
    durationS: [200, 400],
    deathRate: 0.55,
    enemies: { guardian_heavy: 3, founder: 1, forger: 2, surveillance: 2 },
    boss: "skatkrormr",
    zones: ["city_gate", "skyscrapers", "temple"],
  },
};

export const ABILITY_WEIGHTS: Record<Ability, number> = {
  basic: 50,
  magnetic_push: 20,
  magnetic_pull: 15,
  ultimate: 15,
};

/** Cabinet traffic per hour of the day (venue open 9:00–20:00, peaks at lunch and after school). */
export const HOURLY_TRAFFIC = [0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 4, 8, 9, 5, 4, 7, 9, 8, 5, 0, 0, 0, 0];

export const THROWABLE_OBJECTS = ["crate", "rail", "barrel", "scrap", "cart"];
