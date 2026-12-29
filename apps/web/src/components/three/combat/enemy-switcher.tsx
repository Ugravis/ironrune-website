"use client";

import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@ironrune/ui/components/select";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { ArenaEnemy } from "./combat-arena";

export interface SwitcherLabels {
  choose: string;
  previous: string;
  next: string;
}

interface Props {
  enemies: ArenaEnemy[];
  index: number;
  onChange: (index: number) => void;
  labels: SwitcherLabels;
  bossLabel: string;
}

const arrowClass = "p-2 text-muted-foreground transition-colors hover:text-primary";

/** Discreet enemy picker: arrows around a menu grouped by level. */
export function EnemySwitcher({ enemies, index, onChange, labels, bossLabel }: Props) {
  const groups = [...new Set(enemies.map((enemy) => enemy.group))];
  const step = (by: number) => onChange((index + by + enemies.length) % enemies.length);

  return (
    <div className="relative flex items-center justify-center gap-1 pb-4">
      <button type="button" onClick={() => step(-1)} aria-label={labels.previous} className={arrowClass}>
        <ChevronLeftIcon className="size-4" />
      </button>
      <Select value={String(index)} onValueChange={(value) => onChange(Number(value))}>
        <SelectTrigger
          size="sm"
          aria-label={labels.choose}
          className="w-60 justify-center border-transparent font-display tracking-[0.15em] text-muted-foreground uppercase shadow-none hover:text-foreground"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          {groups.map((group) => (
            <SelectGroup key={group}>
              <SelectLabel className="font-display tracking-[0.2em] text-primary uppercase">{group}</SelectLabel>
              {enemies.map((enemy, i) =>
                enemy.group === group ? (
                  <SelectItem key={enemy.slug} value={String(i)}>
                    {enemy.name}
                    {enemy.boss && <span className="font-bold text-primary">{bossLabel}</span>}
                  </SelectItem>
                ) : null,
              )}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
      <button type="button" onClick={() => step(1)} aria-label={labels.next} className={arrowClass}>
        <ChevronRightIcon className="size-4" />
      </button>
    </div>
  );
}
