import type { Review } from "@ironrune/shared";
import { Card, CardContent, CardHeader } from "@ironrune/ui/components/card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { Stars } from "@ironrune/ui/components/stars";
import { getFormatter, getTranslations } from "next-intl/server";
import { Unavailable } from "@/components/layout/page-header";
import { Link } from "@/i18n/navigation";

async function ReviewCard({ review }: { review: Review }) {
  const [t, format] = await Promise.all([getTranslations("Reviews"), getFormatter()]);
  const { author } = review;

  return (
    <Card className="gap-3">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        {author.type === "player" ? (
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-mono font-medium tracking-widest">{author.playerTag}</span>
            {author.rank !== null && (
              <span className="text-xs text-muted-foreground">{t("rank", { rank: author.rank })}</span>
            )}
          </div>
        ) : (
          <span className="font-medium">{author.name}</span>
        )}
        <Stars value={review.rating} label={t("ratingValue", { value: review.rating })} />
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p className="whitespace-pre-line break-words">{review.body}</p>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <time dateTime={review.createdAt}>
            {format.dateTime(new Date(review.createdAt), { dateStyle: "medium" })}
          </time>
          {author.type === "player" && (
            <Link href={`/sessions/${author.sessionId}`} className="hover:text-foreground hover:underline">
              {t("seeGame")} →
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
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
        <Skeleton key={i} className="h-36" />
      ))}
    </div>
  );
}
