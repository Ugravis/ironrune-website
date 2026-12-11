"use client";

import { type AdminGameEvent, type AdminLevelRun, EVENT_TYPES, type EventType } from "@ironrune/shared";
import { Button } from "@ironrune/ui/components/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@ironrune/ui/components/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@ironrune/ui/components/table";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

const STEP = 100;

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}.${String(Math.floor((ms % 1000) / 100))}`;
};

/** Payload as short `key: value` pairs, with known names translated. */
function useDetails() {
  const t = useTranslations();
  return (event: AdminGameEvent) =>
    Object.entries(event.payload)
      .map(([key, value]) => {
        if (key === "enemy" || key === "killer" || key === "source" || key === "boss") return t(`Foes.${value as "miner"}`);
        if (key === "ability") return t(`Admin.abilities.${value as "basic"}`);
        if (value && typeof value === "object") return `${key}: ${JSON.stringify(value)}`;
        return `${key}: ${String(value)}`;
      })
      .join(" · ");
}

export function EventsTable({ events, runs }: { events: AdminGameEvent[]; runs: AdminLevelRun[] }) {
  const t = useTranslations();
  const details = useDetails();
  const [type, setType] = useState<EventType | "all">("all");
  const [run, setRun] = useState<string>("all");
  const [shown, setShown] = useState(STEP);
  const levelOf = useMemo(() => new Map(runs.map((r) => [r.id, r.level])), [runs]);
  const filtered = events.filter((e) => (type === "all" || e.type === type) && (run === "all" || e.levelRunId === run));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Select
          value={type}
          onValueChange={(v) => {
            setType(v as EventType | "all");
            setShown(STEP);
          }}
        >
          <SelectTrigger className="w-48" aria-label={t("Admin.games.eventType")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("Admin.games.allTypes")}</SelectItem>
            {EVENT_TYPES.map((eventType) => (
              <SelectItem key={eventType} value={eventType}>
                {t(`Admin.games.eventTypes.${eventType}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={run}
          onValueChange={(v) => {
            setRun(v);
            setShown(STEP);
          }}
        >
          <SelectTrigger className="w-48" aria-label={t("Admin.games.level")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("Admin.games.allLevels")}</SelectItem>
            {runs.map((r, i) => (
              <SelectItem key={r.id} value={r.id}>
                {i + 1}. {t(`Levels.${r.level}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-24">{t("Admin.games.time")}</TableHead>
            <TableHead className="hidden sm:table-cell">{t("Admin.games.level")}</TableHead>
            <TableHead>{t("Admin.games.eventType")}</TableHead>
            <TableHead>{t("Admin.games.details")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="py-6 text-center text-muted-foreground">
                {t("Admin.games.noEvents")}
              </TableCell>
            </TableRow>
          )}
          {filtered.slice(0, shown).map((event) => {
            const level = levelOf.get(event.levelRunId);
            return (
              <TableRow key={event.id}>
                <TableCell className="font-mono text-xs tabular-nums">{clock(event.tMs)}</TableCell>
                <TableCell className="hidden text-muted-foreground sm:table-cell">{level ? t(`Levels.${level}`) : "—"}</TableCell>
                <TableCell>{t(`Admin.games.eventTypes.${event.type}`)}</TableCell>
                <TableCell className="max-w-md truncate text-muted-foreground">{details(event)}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {filtered.length > shown && (
        <Button variant="outline" size="sm" className="self-center" onClick={() => setShown((n) => n + STEP)}>
          {t("Admin.games.showMore")} ({filtered.length - shown})
        </Button>
      )}
    </div>
  );
}
