"use client";

import type { TrafficReport } from "@ironrune/shared";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@ironrune/ui/components/chart";
import { useFormatter, useTranslations } from "next-intl";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

const toDate = (day: string) => new Date(`${day}T12:00:00`);

export function TrafficChart({ daily }: { daily: TrafficReport["daily"] }) {
  const t = useTranslations("Admin.traffic");
  const format = useFormatter();
  const config = {
    views: { label: t("views"), color: "var(--chart-1)" },
    visits: { label: t("visits"), color: "var(--chart-2)" },
  } satisfies ChartConfig;
  const short = (day: string) => format.dateTime(toDate(day), { day: "numeric", month: "short" });

  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full">
      <AreaChart data={daily} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="day" tickLine={false} axisLine={false} minTickGap={24} tickFormatter={short} />
        <YAxis tickLine={false} axisLine={false} width={36} allowDecimals={false} />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(_, [item]) =>
                item ? format.dateTime(toDate(item.payload.day), { weekday: "short", day: "numeric", month: "long" }) : ""
              }
            />
          }
        />
        <defs>
          {(["views", "visits"] as const).map((key) => (
            <linearGradient key={key} id={`fill-${key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={`var(--color-${key})`} stopOpacity={0.3} />
              <stop offset="100%" stopColor={`var(--color-${key})`} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <Area dataKey="views" type="monotone" stroke="var(--color-views)" strokeWidth={2} fill="url(#fill-views)" />
        <Area dataKey="visits" type="monotone" stroke="var(--color-visits)" strokeWidth={2} fill="url(#fill-visits)" />
        <ChartLegend content={<ChartLegendContent />} />
      </AreaChart>
    </ChartContainer>
  );
}
