import { Skeleton } from "@ironrune/ui/components/skeleton";
import { getFormatter, getTranslations } from "next-intl/server";
import { Unavailable } from "@/components/layout/page-header";
import { getReviews } from "@/lib/api";

export async function LatestReviews() {
  const [t, format, reviews] = await Promise.all([getTranslations(), getFormatter(), getReviews(4)]);
  if (!reviews) return <Unavailable>{t("Common.unavailable")}</Unavailable>;
  if (reviews.items.length === 0) return <Unavailable>{t("Reviews.empty")}</Unavailable>;

  return (
    <ul className="grid gap-x-12 gap-y-8 md:grid-cols-2">
      {reviews.items.map((r) => (
        <li key={r.id} className="border-t-4 border-foreground pt-4">
          <p className="text-xl font-semibold break-words whitespace-pre-line">{r.body}</p>
          <p className="mt-3 font-display text-sm tracking-[0.3em] text-primary uppercase">
            {r.author.type === "player" ? r.author.playerTag : r.author.name} — {r.rating}/5 —{" "}
            {format.dateTime(new Date(r.createdAt), { dateStyle: "medium" })}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function LatestReviewsSkeleton() {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-24" />
      ))}
    </div>
  );
}
