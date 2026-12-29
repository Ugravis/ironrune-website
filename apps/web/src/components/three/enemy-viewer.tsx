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
  loading: () => <Skeleton className="size-full bg-foreground/5" />,
});

/**
 * Turning 3D enemy for previews, mounted only near the viewport: browsers cap the
 * number of live WebGL contexts, and a page can list every enemy.
 */
export function EnemyViewer({ className, autoRotate = true, ...props }: EnemyStageProps & { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const { visible } = useInView(box);
  const reducedMotion = useReducedMotion();

  return (
    <div ref={box} className={cn("relative", className)}>
      {/* Out of flow: the canvas has a fixed pixel size, which would keep the box from shrinking. */}
      <div className="absolute inset-0 **:touch-auto!">
        {visible ? (
          <EnemyStage {...props} autoRotate={autoRotate && !reducedMotion} />
        ) : (
          <Skeleton className="size-full bg-foreground/5" />
        )}
      </div>
    </div>
  );
}
