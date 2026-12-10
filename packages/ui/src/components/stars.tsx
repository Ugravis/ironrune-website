import { Star } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@ironrune/ui/lib/utils";

const VALUES = [1, 2, 3, 4, 5] as const;

/** One star filled at `fill` (0, 0.5 or 1). */
function StarGlyph({ fill, className }: { fill: number; className?: string }) {
  return (
    <span aria-hidden className={cn("relative inline-flex", className)}>
      <Star className="size-full text-muted-foreground/40" />
      {fill > 0 && (
        <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
          {/* Keep the glyph at full size while its box is clipped. */}
          <Star className="h-full max-w-none fill-primary text-primary" style={{ width: `${100 / fill}%` }} />
        </span>
      )}
    </span>
  );
}

/** Fill of the `star`-th star (1-5) for a rating rounded to the nearest half. */
function fillOf(value: number, star: number) {
  const rounded = Math.round(value * 2) / 2;
  return Math.min(1, Math.max(0, rounded - (star - 1)));
}

/** Read-only rating out of 5, in half stars; `label` is the accessible text (e.g. "4.5 stars"). */
function Stars({ value, label, className }: { value: number; label: string; className?: string }) {
  return (
    <span role="img" aria-label={label} className={cn("inline-flex gap-0.5", className)}>
      {VALUES.map((v) => (
        <StarGlyph key={v} fill={fillOf(value, v)} className="size-4" />
      ))}
    </span>
  );
}

interface StarsInputProps extends Omit<ComponentProps<"fieldset">, "onChange"> {
  name: string;
  /** 0 (none yet) or 0.5 to 5. */
  value: number;
  onChange: (value: number) => void;
  legend: string;
  /** Accessible label of each option, e.g. `(v) => "3.5 stars"`. */
  optionLabel: (value: number) => string;
}

/** 0.5-5 star picker: each star has a left (half) and right (full) native radio. */
function StarsInput({ name, value, onChange, legend, optionLabel, className, ...props }: StarsInputProps) {
  return (
    <fieldset className={cn("flex flex-col gap-2", className)} {...props}>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex gap-1">
        {VALUES.map((v) => (
          <span key={v} className="relative size-7">
            <StarGlyph fill={fillOf(value, v)} className="size-7" />
            {[v - 0.5, v].map((option) => (
              <label
                key={option}
                className={cn(
                  "absolute inset-y-0 w-1/2 cursor-pointer rounded-sm focus-within:ring-2 focus-within:ring-ring",
                  option === v ? "right-0" : "left-0",
                )}
              >
                <input
                  type="radio"
                  name={name}
                  value={option}
                  checked={value === option}
                  onChange={() => onChange(option)}
                  className="sr-only"
                  aria-label={optionLabel(option)}
                />
              </label>
            ))}
          </span>
        ))}
      </div>
    </fieldset>
  );
}

export { Stars, StarsInput };
