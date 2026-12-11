"use client";

import { Skeleton } from "@ironrune/ui/components/skeleton";
import { cn } from "@ironrune/ui/lib/utils";
import dynamic from "next/dynamic";
import { useRef } from "react";
import { useInView } from "@/lib/hooks/use-in-view";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import type { EnemyStageProps } from "./enemy-stage";

const EnemyStage = dynamic(() => import("./enemy-stage"), {
  ssr: false,
  loading: () => <Skeleton className="size-full bg-white/10" />,
});

/**
 * Turning 3D enemy for previews, loaded only once scrolled into view and paused
 * while offscreen, so several viewers on a page stay cheap.
 */
export function EnemyViewer({ className, autoRotate = true, ...props }: EnemyStageProps & { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const { seen, visible } = useInView(box);
  const reducedMotion = useReducedMotion();

  return (
    <div ref={box} className={cn("relative", className)}>
      {seen ? (
        <EnemyStage {...props} autoRotate={autoRotate && !reducedMotion} active={visible} />
      ) : (
        <Skeleton className="size-full bg-white/10" />
      )}
    </div>
  );
}
