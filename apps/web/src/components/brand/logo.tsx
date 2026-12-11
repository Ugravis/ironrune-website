import { cn } from "@ironrune/ui/lib/utils";
import Image from "next/image";
import { withBasePath } from "@/env";

export const LOGO = { src: withBasePath("/brand/ironrune-logo.png"), width: 1200, height: 919 } as const;

/** Flat game logo (transparent PNG, drawn for dark backgrounds). */
export function Logo({ alt, className, sizes = "160px" }: { alt: string; className?: string; sizes?: string }) {
  return <Image {...LOGO} alt={alt} sizes={sizes} className={cn("h-auto select-none", className)} />;
}
