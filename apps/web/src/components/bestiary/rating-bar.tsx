import type { Rating } from "@/lib/bestiary";

/** Five slanted segments, the first `value` filled. */
export function RatingBar({ label, value }: { label: string; value: Rating }) {
  return (
    <div className="flex items-center gap-4">
      <dt className="w-24 font-display text-sm tracking-[0.2em] uppercase">{label}</dt>
      <dd className="flex gap-1" aria-label={`${value}/5`}>
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} aria-hidden className={`h-3 w-7 -skew-x-12 ${i < value ? "bg-primary" : "bg-border"}`} />
        ))}
      </dd>
    </div>
  );
}
