"use client";

import { cn } from "@ironrune/ui/lib/utils";
import { useEffect, useRef } from "react";

const SHAKE: Keyframe[] = [
  { transform: "translateX(0)" },
  { transform: "translateX(-5px) rotate(-1.5deg)" },
  { transform: "translateX(5px) rotate(1.5deg)" },
  { transform: "translateX(0)" },
];

/** Slanted bar: the red fill drops at once, a white "ghost" catches up a beat later. */
export function HealthBar({ name, hp, maxHp, hitSignal, label }: { name: string; hp: number; maxHp: number; hitSignal: number; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const percent = `${(hp / maxHp) * 100}%`;
  const low = hp / maxHp < 0.3;

  useEffect(() => {
    if (hitSignal > 0) box.current?.animate(SHAKE, { duration: 250, easing: "ease-out" });
  }, [hitSignal]);

  return (
    <div ref={box} className={cn("pointer-events-none flex min-w-44 flex-col gap-1 transition-opacity duration-500 select-none", hp <= 0 && "opacity-0")}>
      <div className="flex items-baseline justify-between gap-2 bg-foreground/85 px-2 py-0.5 font-display text-xs font-bold tracking-[0.2em] whitespace-nowrap text-background uppercase">
        <span>{name}</span>
        <span className="tabular-nums">
          {hp} / {maxHp} {label}
        </span>
      </div>
      <div className="relative h-3.5 -skew-x-12 overflow-hidden bg-foreground ring-2 ring-foreground">
        <div className="absolute inset-y-0 left-0 bg-white transition-[width] delay-200 duration-700 ease-out" style={{ width: percent }} />
        <div
          className={cn("absolute inset-y-0 left-0 bg-gradient-to-r from-primary to-[oklch(0.65_0.22_25)] transition-[width] duration-150", low && "animate-pulse")}
          style={{ width: percent }}
        />
      </div>
    </div>
  );
}
