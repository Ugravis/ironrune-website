import { Skeleton } from "@ironrune/ui/components/skeleton";
import { Stars } from "@ironrune/ui/components/stars";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader, Unavailable } from "@/components/layout/page-header";
import { ReviewForm } from "@/components/reviews/review-form";
import { ReviewFormGate } from "@/components/reviews/review-form-gate";
import { ReviewList, ReviewListSkeleton } from "@/components/reviews/review-list";
import { getReviews } from "@/lib/api";
import { SURVEY_URL } from "@/lib/project";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Reviews");
  return { title: t("title"), description: t("description") };
}

async function Reviews() {
  const [t, format, reviews] = await Promise.all([getTranslations(), getFormatter(), getReviews(50)]);
  if (!reviews) return <Unavailable>{t("Common.unavailable")}</Unavailable>;

  return (
    <div className="flex flex-col gap-8">
      {reviews.averageRating !== null && (
        <div className="flex flex-wrap items-end gap-x-6 gap-y-2 bg-ink p-6 text-ink-foreground [clip-path:polygon(0_0,100%_0,97%_100%,0_100%)]">
          <p className="font-display text-7xl leading-none font-bold tabular-nums sm:text-8xl">
            {format.number(reviews.averageRating, { maximumFractionDigits: 1 })}
            <span className="text-3xl text-ink-foreground/50"> / 5</span>
          </p>
          <div className="flex flex-col gap-2 pb-2">
            <Stars value={reviews.averageRating} label={t("Reviews.ratingValue", { value: reviews.averageRating })} className="[&>span]:size-6" />
            <p className="font-display text-sm tracking-[0.3em] text-ink-foreground/60 uppercase">
              {t("Reviews.count", { total: reviews.total })}
            </p>
          </div>
        </div>
      )}
      <ReviewList reviews={reviews.items} />
    </div>
  );
}

export default async function ReviewsPage() {
  const t = await getTranslations("Reviews");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-12">
      <PageHeader title={t("title")} description={t("description")} />
      <section className="flex flex-col items-start gap-5 border-l-4 border-primary bg-panel p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-2xl font-bold uppercase sm:text-3xl">{t("surveyTitle")}</h2>
          <p className="text-muted-foreground">{t("surveyText")}</p>
        </div>
        <a
          href={SURVEY_URL}
          target="_blank"
          rel="noopener"
          className="shrink-0 -skew-x-12 bg-primary px-8 py-3 font-display text-lg font-bold tracking-[0.2em] text-primary-foreground uppercase hover:bg-ink hover:text-ink-foreground"
        >
          <span className="inline-block skew-x-12">{t("surveyLink")} →</span>
        </a>
      </section>
      <div className="grid items-start gap-8 lg:grid-cols-[2fr_1fr]">
        <Suspense
          fallback={
            <div className="flex flex-col gap-8">
              <Skeleton className="h-36" />
              <ReviewListSkeleton />
            </div>
          }
        >
          <Reviews />
        </Suspense>
        {/* Form first on mobile, beside the list on large screens. */}
        <section className="order-first flex flex-col gap-4 border-t-4 border-primary bg-panel p-6 lg:sticky lg:top-24 lg:order-none">
          <h2 className="font-display text-3xl font-bold uppercase">{t("formTitle")}</h2>
          <Suspense fallback={<Skeleton className="h-64" />}>
            <ReviewFormGate>
              <ReviewForm />
            </ReviewFormGate>
          </Suspense>
        </section>
      </div>
    </main>
  );
}
