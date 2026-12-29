import type { Boss } from "@ironrune/shared";
import type { FoeModel } from "./bestiary";

/** A level boss with a 3D model. Its text is in the `LevelsPage.bosses` messages. */
export interface BossEntry extends FoeModel {
  slug: Boss;
  /**
   * How long its click fight lasts, on the scale of the enemies' hit points (`enemyHp`).
   * The HP shown come from the admin (`boss.*.hp`): damage is scaled to keep this length.
   */
  fightLength: number;
}

export const BOSS_ENTRIES: readonly BossEntry[] = [
  {
    slug: "excavator",
    model: "/models/Excavator.glb",
    idle: "Idle",
    walk: "Move",
    attacks: ["Attack_Claw", "Attack_Slam", "Attack_Spin", "Attack_Magnet"],
    animations: ["Idle", "Move", "Attack_Claw", "Attack_Slam", "Attack_Spin", "Attack_Magnet", "Hit", "Death"],
    size: 3.2,
    fightLength: 900,
  },
  {
    slug: "proto_skormr",
    model: "/models/ProtoSkormr.glb",
    idle: "Idle",
    walk: "Walk",
    attacks: ["Attack_Claw", "Draco_Whip", "Super_Flare", "Mega_Atomnium", "Final_Phantasmagoria"],
    animations: ["Idle", "Walk", "Attack_Claw", "Draco_Whip", "Super_Flare", "Mega_Atomnium", "Final_Phantasmagoria", "Stunned", "Death"],
    size: 4,
    yaw: -0.8,
    fightLength: 1200,
  },
];
