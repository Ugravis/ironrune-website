"use client";

import { Skeleton } from "@ironrune/ui/components/skeleton";
import { cn } from "@ironrune/ui/lib/utils";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { withBasePath } from "@/env";
import { useInView } from "@/lib/hooks/use-in-view";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import type { Clip } from "../enemy-model";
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
  model: string;
  walk: string;
  attacks: readonly string[];
  maxHp: number;
}

export interface ArenaLabels {
  strike: string;
  ko: string;
  crit: string;
  hp: string;
}

interface Props {
  enemies: ArenaEnemy[];
  /** `cycle`: the next enemy steps in after a kill; `revive`: the same one comes back. */
  mode: "cycle" | "revive";
  labels: ArenaLabels;
  /** Roams and attacks on its own. */
  autoAttack?: boolean;
  zoom?: boolean;
  followPointer?: boolean;
  /** Extra clips the visitor can trigger (bestiary). */
  picker?: { id: string; label: string; loop: boolean }[];
  pickerLabel?: string;
  /** Text colour of the overlays, to match the background. */
  tone?: "light" | "dark";
  className?: string;
}

type Phase = "alive" | "dying" | "down" | "vanish";

/** Click fight around one 3D enemy: health bar, damage numbers, death, respawn. */
export function CombatArena({ enemies, mode, labels, autoAttack = false, zoom = false, followPointer = false, picker, pickerLabel, tone = "light", className }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const { seen, visible } = useInView(box);
  const reducedMotion = useReducedMotion();

  const [index, setIndex] = useState(0);
  const [life, setLife] = useState(0);
  const [phase, setPhase] = useState<Phase>("alive");
  const [engaged, setEngaged] = useState(false);
  const [hovering, setHovering] = useState(false);
  const enemy = enemies[index] ?? enemies[0]!;
  const combat = useCombat(enemy.maxHp);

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
      else playClip({ name: enemy.walk });
    },
    [enemy.walk, playClip],
  );

  useEffect(() => {
    if (phase === "down") {
      const timer = setTimeout(() => setPhase("vanish"), DOWN_MS);
      return () => clearTimeout(timer);
    }
    if (phase === "vanish") {
      const timer = setTimeout(() => {
        const nextIndex = mode === "cycle" ? (index + 1) % enemies.length : index;
        const next = enemies[nextIndex] ?? enemy;
        setIndex(nextIndex);
        combat.revive(next.maxHp);
        setLife((l) => l + 1);
        playClip({ name: next.walk });
        setPhase("alive");
      }, VANISH_MS);
      return () => clearTimeout(timer);
    }
  }, [phase, mode, index, enemies, enemy, combat, playClip]);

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
    if (phase !== "alive") return;
    if (id === DEATH) {
      combat.revive(0);
      die();
    } else playClip({ name: id, once: !loop });
  };

  const ink = tone === "light" ? "text-foreground" : "text-ink-foreground";

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div ref={box} className={cn("relative min-h-0 flex-1", hovering && phase === "alive" && "cursor-crosshair")}>
        {seen ? (
          <CombatStage
            model={enemy.model}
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
            labels={{ hp: labels.hp, crit: labels.crit }}
            zoom={zoom}
            followPointer={followPointer && !reducedMotion}
            active={visible}
          />
        ) : (
          <Skeleton className="size-full bg-foreground/5" />
        )}

        {!engaged && phase === "alive" && (
          <p className={cn("pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 animate-bounce font-display text-sm font-bold tracking-[0.3em] whitespace-nowrap uppercase", ink)}>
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

      {picker && (
        <div role="group" aria-label={pickerLabel} className="flex flex-wrap justify-center gap-2">
          {picker.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === clip.name}
              onClick={() => pick(p.id, p.loop)}
              className={cn(
                "-skew-x-12 border border-ink-foreground/30 px-3 py-1 font-display text-sm tracking-[0.15em] uppercase transition-colors",
                p.id === clip.name ? "border-primary bg-primary text-primary-foreground" : "text-ink-foreground/80 hover:border-ink-foreground",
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
