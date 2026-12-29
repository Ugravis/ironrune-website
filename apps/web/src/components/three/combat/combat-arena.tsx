"use client";

import { Skeleton } from "@ironrune/ui/components/skeleton";
import { cn } from "@ironrune/ui/lib/utils";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { withBasePath } from "@/env";
import { useInView } from "@/lib/hooks/use-in-view";
import { useLingering } from "@/lib/hooks/use-lingering";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import type { Clip } from "../enemy-model";
import { EnemySwitcher, type SwitcherLabels } from "./enemy-switcher";
import { useCombat } from "./use-combat";

const CombatStage = dynamic(() => import("./combat-stage"), {
  ssr: false,
  loading: () => <Skeleton className="size-full bg-foreground/5" />,
});

const DEATH = "Death";
/** Pause on the corpse, then the time the model takes to shrink away. */
const DOWN_MS = 700;
const VANISH_MS = 450;

export interface ArenaEnemy {
  slug: string;
  name: string;
  /** Level name, heading its group in the switcher. */
  group: string;
  model: string;
  size?: number;
  /** Turn that makes it face the camera, in radians. */
  yaw?: number;
  boss: boolean;
  walk: string;
  attacks: readonly string[];
  maxHp: number;
  /** Multiplies the damage of each click. */
  damageScale: number;
}

export interface ArenaLabels {
  strike: string;
  ko: string;
  crit: string;
  hp: string;
  boss: string;
}

interface Props {
  enemies: ArenaEnemy[];
  /** `cycle`: the next enemy steps in after a kill; `revive`: the same one comes back. */
  mode: "cycle" | "revive";
  labels: ArenaLabels;
  /** Roams and attacks on its own. */
  autoAttack?: boolean;
  followPointer?: boolean;
  /** Extra turn away from the camera, in radians. */
  turn?: number;
  /** Extra clips the visitor can trigger (bestiary). */
  picker?: { id: string; label: string; loop: boolean }[];
  pickerLabel?: string;
  /** Shows a control to change enemy. */
  switcher?: SwitcherLabels;
  className?: string;
}

type Phase = "alive" | "dying" | "down" | "vanish";

/** Click fight around one 3D enemy: health bar, damage numbers, death, respawn. */
export function CombatArena({ enemies, mode, labels, autoAttack = false, followPointer = false, turn = 0, picker, pickerLabel, switcher, className }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const { seen, visible } = useInView(box);
  const mounted = useLingering(visible);
  const reducedMotion = useReducedMotion();

  const [index, setIndex] = useState(0);
  const [life, setLife] = useState(0);
  const [phase, setPhase] = useState<Phase>("alive");
  const [engaged, setEngaged] = useState(false);
  const [hovering, setHovering] = useState(false);
  const enemy = enemies[index] ?? enemies[0]!;
  const combat = useCombat(enemy.maxHp, enemy.damageScale);

  const cue = useRef(0);
  const [clip, setClip] = useState<Clip>({ name: enemy.walk });
  const playClip = useCallback((next: Omit<Clip, "cue">) => setClip({ ...next, cue: ++cue.current }), []);

  // Roam, then lash out every few seconds.
  useEffect(() => {
    if (!autoAttack || reducedMotion || phase !== "alive" || clip.name !== enemy.walk || !visible) return;
    const timer = setTimeout(() => {
      const attack = enemy.attacks[Math.floor(Math.random() * enemy.attacks.length)];
      if (attack) playClip({ name: attack, once: true });
    }, 2500 + Math.random() * 3500);
    return () => clearTimeout(timer);
  }, [autoAttack, reducedMotion, phase, clip, enemy, visible, playClip]);

  const die = useCallback(() => {
    setPhase("dying");
    playClip({ name: DEATH, once: true, hold: true });
  }, [playClip]);

  const onClipEnd = useCallback(
    (name: string) => {
      if (name === DEATH) setPhase("down");
      // A clip can still end while fading out: it must not replace the one playing now,
      // or it would cut the death short and leave the fight stuck in `dying`.
      else setClip((current) => (current.name === name ? { name: enemy.walk, cue: ++cue.current } : current));
    },
    [enemy.walk],
  );

  const spawn = useCallback(
    (nextIndex: number, firstClip?: Omit<Clip, "cue">) => {
      const next = enemies[nextIndex];
      if (!next) return;
      setIndex(nextIndex);
      combat.revive(next.maxHp);
      setLife((l) => l + 1);
      playClip(firstClip ?? { name: next.walk });
      setPhase("alive");
    },
    [enemies, combat, playClip],
  );

  useEffect(() => {
    if (phase === "down") {
      const timer = setTimeout(() => setPhase("vanish"), DOWN_MS);
      return () => clearTimeout(timer);
    }
    if (phase === "vanish") {
      const timer = setTimeout(() => spawn(mode === "cycle" ? (index + 1) % enemies.length : index), VANISH_MS);
      return () => clearTimeout(timer);
    }
  }, [phase, mode, index, enemies.length, spawn]);

  // Warm the next model so the swap is instant.
  useEffect(() => {
    const next = enemies[(index + 1) % enemies.length];
    if (mode === "cycle" && seen && next) void import("@react-three/drei").then(({ useGLTF }) => useGLTF.preload(withBasePath(next.model)));
  }, [mode, seen, index, enemies]);

  const strike = useCallback(
    (point: [number, number, number]) => {
      if (phase !== "alive") return;
      setEngaged(true);
      if (combat.strike(point)) die();
    },
    [phase, combat, die],
  );

  const pick = (id: string, loop: boolean) => {
    if (phase !== "alive") {
      // Picking a clip on a dead enemy brings it back at once.
      if (id !== DEATH) spawn(index, { name: id, once: !loop });
      return;
    }
    if (id === DEATH) {
      combat.revive(0);
      die();
    } else playClip({ name: id, once: !loop });
  };

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div ref={box} className={cn("relative min-h-0 flex-1", hovering && phase === "alive" && "cursor-crosshair")}>
        {/* Out of flow: the canvas has a fixed pixel size, which would keep the box from shrinking. */}
        {/* OrbitControls blocks touch scrolling: give vertical swipes back to the page. */}
        <div className="absolute inset-0 **:touch-pan-y!">
          {/* Unmounted offscreen: browsers cap live WebGL contexts, and the bestiary lists every enemy. */}
          {mounted ? (
            <CombatStage
              model={enemy.model}
              targetSize={enemy.size}
              yaw={(enemy.yaw ?? 0) + turn}
              boss={enemy.boss}
              name={enemy.name}
              modelKey={`${enemy.slug}-${life}`}
              clip={clip}
              onClipEnd={onClipEnd}
              hp={combat.hp}
              maxHp={enemy.maxHp}
              hits={combat.hits}
              hitSignal={combat.hitSignal}
              vanish={phase === "vanish"}
              onStrike={strike}
              onHover={setHovering}
              labels={{ hp: labels.hp, crit: labels.crit, boss: labels.boss }}
              followPointer={followPointer && !reducedMotion}
              active={visible}
            />
          ) : (
            <Skeleton className="size-full bg-foreground/5" />
          )}
        </div>

        {!engaged && phase === "alive" && (
          <p className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 animate-bounce font-display text-sm font-bold tracking-[0.3em] whitespace-nowrap uppercase">
            ⚔ {labels.strike}
          </p>
        )}
        {(phase === "dying" || phase === "down") && (
          <p
            key={life}
            aria-live="assertive"
            className="pointer-events-none absolute inset-0 flex animate-[ko-pop_1.6s_ease-out_forwards] items-center justify-center font-display text-8xl font-bold text-primary [-webkit-text-stroke:3px_white] [text-shadow:0_6px_0_rgb(0_0_0/0.3)]"
          >
            {labels.ko}
          </p>
        )}
      </div>

      {switcher && enemies.length > 1 && <EnemySwitcher enemies={enemies} index={index} onChange={(next) => spawn(next)} labels={switcher} bossLabel={labels.boss} />}

      {picker && (
        <div role="group" aria-label={pickerLabel} className="flex flex-wrap justify-center gap-2">
          {picker.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === clip.name}
              onClick={() => pick(p.id, p.loop)}
              className={cn(
                "-skew-x-12 border border-foreground/30 px-3 py-1 font-display text-sm tracking-[0.15em] uppercase transition-colors",
                p.id === clip.name ? "border-primary bg-primary text-primary-foreground" : "text-foreground/80 hover:border-foreground",
              )}
            >
              <span className="inline-block skew-x-12">{p.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
