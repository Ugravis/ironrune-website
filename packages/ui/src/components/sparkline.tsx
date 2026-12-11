"use client"

import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts"

interface SparklineProps {
  values: number[]
  /** CSS color, e.g. `var(--chart-1)`. */
  color: string
  /** `area` fills under the line (cumulative series), `line` does not. */
  variant?: "line" | "area"
}

/** Decorative trend line: the KPI value and caption carry the data for screen readers. */
export function Sparkline({ values, color, variant = "line" }: SparklineProps) {
  const data = values.map((value, index) => ({ index, value }))
  const id = `spark-${color.replace(/[^a-z0-9]/gi, "")}`

  return (
    <div aria-hidden className="h-12 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 2, left: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={variant === "area" ? 0.25 : 0} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={[0, "dataMax"]} />
          <Area
            type="linear"
            dataKey="value"
            stroke={color}
            strokeWidth={1.75}
            fill={`url(#${id})`}
            isAnimationActive={false}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
