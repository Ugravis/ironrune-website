import type { Review } from "@ironrune/shared";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { Stars } from "@ironrune/ui/components/stars";
import { getFormatter, getTranslations } from "next-intl/server";
import { Unavailable } from "@/components/layout/page-header";
import { Link } from "@/i18n/navigation";

async function ReviewCard({ review }: { review: Review }) {
  const [t, format] = await Promise.all([getTranslations("Reviews"), getFormatter()]);
  const { author } = review;

  return (
    <article className="flex h-full flex-col gap-4 border-t-4 border-foreground bg-panel p-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        {author.type === "player" ? (
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-2xl font-bold tracking-[0.3em]">{author.playerTag}</span>
            {author.rank !== null && (
              <span className="font-display text-xs tracking-[0.2em] text-primary uppercase">{t("rank", { rank: author.rank })}</span>
            )}
          </div>
        ) : (
          <span className="font-display text-2xl font-bold">{author.name}</span>
        )}
        <Stars value={review.rating} label={t("ratingValue", { value: review.rating })} />
      </header>
      <p className="flex-1 text-lg break-words whitespace-pre-line">{review.body}</p>
      <footer className="flex flex-wrap items-center justify-between gap-2 font-display text-xs tracking-[0.2em] text-muted-foreground uppercase">
        <time dateTime={review.createdAt}>{format.dateTime(new Date(review.createdAt), { dateStyle: "medium" })}</time>
        {author.type === "player" && (
          <Link href={`/sessions/${author.sessionId}`} className="text-primary hover:underline">
            {t("seeGame")} →
          </Link>
        )}
      </footer>
    </article>
  );
}

export async function ReviewList({ reviews }: { reviews: Review[] }) {
  const t = await getTranslations("Reviews");
  if (reviews.length === 0) return <Unavailable>{t("empty")}</Unavailable>;

  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {reviews.map((review) => (
        <li key={review.id}>
          <ReviewCard review={review} />
        </li>
      ))}
    </ul>
  );
}

export function ReviewListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-44" />
      ))}
    </div>
  );
}
