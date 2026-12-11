import { ArrowDownRightIcon, ArrowUpRightIcon, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@ironrune/ui/lib/utils"
import { Card } from "@ironrune/ui/components/card"
import { Skeleton } from "@ironrune/ui/components/skeleton"
import { Sparkline } from "@ironrune/ui/components/sparkline"

export type KpiTone = 1 | 2 | 3 | 4 | 5

interface KpiCardProps {
  icon: LucideIcon
  label: ReactNode
  value: ReactNode
  caption?: ReactNode
  /** Relative change, e.g. `0.12` for +12 %. `null` hides the badge. */
  delta?: number | null
  /** Formatted delta (locale-aware), shown in the badge. */
  deltaLabel?: ReactNode
  /** When a rise is bad news (deaths, rejected reviews...). */
  invertDelta?: boolean
  trend?: number[]
  trendVariant?: "line" | "area"
  tone?: KpiTone
}

const TONES: Record<KpiTone, string> = {
  1: "text-chart-1",
  2: "text-chart-2",
  3: "text-chart-3",
  4: "text-chart-4",
  5: "text-chart-5",
}

function DeltaBadge({ delta, label, invert }: { delta: number; label: ReactNode; invert: boolean }) {
  const up = delta > 0
  const good = delta === 0 ? null : up !== invert
  const Icon = up ? ArrowUpRightIcon : ArrowDownRightIcon
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
        good === null && "bg-muted text-muted-foreground",
        good === true && "bg-success/15 text-success",
        good === false && "bg-destructive/15 text-destructive",
      )}
    >
      {delta !== 0 && <Icon aria-hidden className="size-3" />}
      {label}
    </span>
  )
}

/** Dashboard tile: icon + label, big value, optional delta badge, caption and sparkline. */
export function KpiCard({
  icon: Icon,
  label,
  value,
  caption,
  delta = null,
  deltaLabel,
  invertDelta = false,
  trend,
  trendVariant = "line",
  tone = 1,
}: KpiCardProps) {
  return (
    <Card className="gap-3 p-5">
      <div className="flex items-center gap-3">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg bg-background", TONES[tone])}>
          <Icon aria-hidden className="size-4.5" />
        </span>
        <h3 className="truncate text-sm text-muted-foreground">{label}</h3>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
        {delta !== null && deltaLabel !== undefined && (
          <DeltaBadge delta={delta} label={deltaLabel} invert={invertDelta} />
        )}
      </div>
      {caption && <p className="text-sm text-muted-foreground">{caption}</p>}
      {trend && trend.length > 1 && (
        <Sparkline values={trend} color={`var(--chart-${tone})`} variant={trendVariant} />
      )}
    </Card>
  )
}

export function KpiCardSkeleton() {
  return <Skeleton className="h-44 rounded-xl" />
}

/** Responsive row of KPI cards. */
export function KpiGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-4", className)}>{children}</div>
}
