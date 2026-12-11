"use client";

import type { CabinetStatusResponse } from "@ironrune/shared";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@ironrune/ui/components/chart";
import { useTranslations } from "next-intl";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

type ByHour = CabinetStatusResponse["attendance"]["byHour"];

export function AttendanceChart({ byHour }: { byHour: ByHour }) {
  const t = useTranslations("Cabinet");
  const config = { games: { label: t("games"), color: "var(--primary)" } } satisfies ChartConfig;

  return (
    <ChartContainer config={config} className="aspect-auto h-48 w-full">
      <BarChart data={byHour} margin={{ left: 0, right: 0, top: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
        <XAxis
          dataKey="hour"
          tickLine={false}
          axisLine={false}
          interval={2}
          tickFormatter={(hour: number) => t("hour", { hour })}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent labelFormatter={(_, [item]) => t("hour", { hour: item?.payload.hour })} />}
        />
        <Bar dataKey="games" fill="var(--color-games)" radius={0} />
      </BarChart>
    </ChartContainer>
  );
}
