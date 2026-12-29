"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface Hit {
  id: number;
  damage: number;
  crit: boolean;
  point: [number, number, number];
  /** Horizontal drift of the damage number, in px. */
  drift: number;
}

const BASE_DAMAGE = 28;
const DAMAGE_SPREAD = 24;
const CRIT_CHANCE = 0.18;
const CRIT_MULTIPLIER = 2.2;
const POPUP_MS = 900;

/** Hit points, damage rolls and floating damage numbers for one click fight. */
export function useCombat(maxHp: number, damageScale = 1) {
  const [hp, setHp] = useState(maxHp);
  const [hits, setHits] = useState<Hit[]>([]);
  const [hitSignal, setHitSignal] = useState(0);
  const nextId = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const strike = useCallback(
    /** Returns true on the killing blow. */
    (point: [number, number, number]): boolean => {
      if (hp <= 0) return false;
      const crit = Math.random() < CRIT_CHANCE;
      const damage = Math.round((BASE_DAMAGE + Math.random() * DAMAGE_SPREAD) * (crit ? CRIT_MULTIPLIER : 1) * damageScale);
      const id = ++nextId.current;
      setHp((current) => Math.max(0, current - damage));
      setHitSignal((signal) => signal + 1);
      setHits((list) => [...list.slice(-8), { id, damage, crit, point, drift: (Math.random() - 0.5) * 60 }]);
      const timer = setTimeout(() => {
        setHits((list) => list.filter((h) => h.id !== id));
        timers.current.delete(timer);
      }, POPUP_MS);
      timers.current.add(timer);
      return hp - damage <= 0;
    },
    [hp, damageScale],
  );

  const revive = useCallback((hpMax: number) => {
    setHp(hpMax);
    setHits([]);
  }, []);

  return { hp, hits, hitSignal, dead: hp <= 0, strike, revive };
}
