"use client";

import type { AdminStats } from "@ironrune/shared";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@ironrune/ui/components/chart";
import { useFormatter, useTranslations } from "next-intl";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

const toDate = (day: string) => new Date(`${day}T12:00:00`);

export function GamesChart({ daily }: { daily: AdminStats["daily"] }) {
  const t = useTranslations("Admin.overview");
  const format = useFormatter();
  const data = daily.map((d) => ({ day: d.day, completed: d.completed, other: d.games - d.completed }));
  const config = {
    completed: { label: t("chartCompleted"), color: "var(--chart-2)" },
    other: { label: t("chartOther"), color: "var(--chart-1)" },
  } satisfies ChartConfig;

  return (
    <ChartContainer config={config} className="aspect-auto h-64 w-full">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="day"
          tickLine={false}
          axisLine={false}
          minTickGap={24}
          tickFormatter={(day: string) => format.dateTime(toDate(day), { day: "numeric", month: "short" })}
        />
        <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              labelFormatter={(_, [item]) =>
                item ? format.dateTime(toDate(item.payload.day), { weekday: "short", day: "numeric", month: "long" }) : ""
              }
            />
          }
        />
        <Bar dataKey="completed" stackId="games" fill="var(--color-completed)" />
        <Bar dataKey="other" stackId="games" fill="var(--color-other)" radius={[3, 3, 0, 0]} />
        <ChartLegend content={<ChartLegendContent />} />
      </BarChart>
    </ChartContainer>
  );
}
