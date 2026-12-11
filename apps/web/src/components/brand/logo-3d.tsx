"use client";

import { cn } from "@ironrune/ui/lib/utils";
import Image from "next/image";
import { type PointerEvent, useRef } from "react";
import { LOGO } from "./logo";

/** Copies stacked behind the face; more layers, thicker metal. */
const DEPTH_LAYERS = 16;
const LAYER_GAP_PX = 1.5;
const MAX_TILT_DEG = 18;
const SIZES = "(min-width: 1024px) 40vw, 90vw";

/**
 * Logo extruded in CSS 3D: darkened copies stacked along Z give it thickness,
 * it sways on its own and tilts towards the pointer.
 */
export function Logo3D({ alt, className }: { alt: string; className?: string }) {
  const tilt = useRef<HTMLDivElement>(null);

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    tilt.current?.style.setProperty("--ry", `${x * MAX_TILT_DEG * 2}deg`);
    tilt.current?.style.setProperty("--rx", `${-y * MAX_TILT_DEG * 2}deg`);
  };
  const onLeave = () => {
    tilt.current?.style.setProperty("--ry", "0deg");
    tilt.current?.style.setProperty("--rx", "0deg");
  };

  return (
    <div className={cn("[perspective:1400px]", className)} onPointerMove={onMove} onPointerLeave={onLeave}>
      <div className="[transform-style:preserve-3d] motion-safe:animate-[logo-sway_9s_ease-in-out_infinite]">
        <div
          ref={tilt}
          className="relative transition-transform duration-300 ease-out [transform-style:preserve-3d] [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))]"
        >
          {Array.from({ length: DEPTH_LAYERS }, (_, i) => (
            <Image
              key={i}
              {...LOGO}
              alt=""
              aria-hidden
              sizes={SIZES}
              className="pointer-events-none absolute inset-0 h-auto w-full select-none"
              style={{
                transform: `translateZ(${-(i + 1) * LAYER_GAP_PX}px)`,
                filter: `brightness(${0.55 - (i / DEPTH_LAYERS) * 0.4}) saturate(0.8)`,
              }}
            />
          ))}
          <Image
            {...LOGO}
            alt={alt}
            sizes={SIZES}
            priority
            className="relative h-auto w-full select-none drop-shadow-[0_30px_40px_rgb(0_0_0/0.55)] [transform:translateZ(1px)]"
          />
        </div>
      </div>
    </div>
  );
}
