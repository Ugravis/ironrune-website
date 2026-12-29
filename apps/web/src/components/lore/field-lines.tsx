import { cn } from "@ironrune/ui/lib/utils";

/** Half the distance between the two poles. */
const REACH = 250;
/** Angle at which each line leaves the pole: flat ones first, wide loops last. */
const ANGLES = [14, 32, 50, 68, 86, 104, 122, 138];

/** Arc through both poles, above (sweep 1) or below (sweep 0) the axis. */
function line(angle: number, sweep: 0 | 1) {
  const radius = (REACH / Math.sin((angle * Math.PI) / 180)).toFixed(2);
  return `M ${-REACH} 0 A ${radius} ${radius} 0 ${angle > 90 ? 1 : 0} ${sweep} ${REACH} 0`;
}

/** Magnetic field between a red and an ice pole, flowing from one to the other. */
export function FieldLines({ className }: { className?: string }) {
  return (
    <svg viewBox="-620 -480 1240 960" aria-hidden preserveAspectRatio="xMidYMid slice" className={cn("pointer-events-none", className)}>
      <defs>
        <linearGradient id="field" gradientUnits="userSpaceOnUse" x1={-REACH} x2={REACH} y1="0" y2="0">
          <stop offset="0" stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--ice)" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#field)" strokeWidth="2.5" strokeDasharray="22 10" className="motion-safe:animate-field">
        {ANGLES.flatMap((angle) => [line(angle, 1), line(angle, 0)]).map((d) => (
          <path key={d} d={d} />
        ))}
        {/* A hair off the axis: a flat line has no height for some renderers to paint. */}
        <path d={`M ${-REACH} 0 L ${REACH} 0.01`} />
      </g>
      <circle cx={-REACH} r="26" fill="var(--primary)" />
      <circle cx={REACH} r="26" fill="var(--ice)" />
    </svg>
  );
}
