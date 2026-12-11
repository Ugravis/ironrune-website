import { Card, CardContent, CardHeader, CardTitle } from "@ironrune/ui/components/card";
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

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Reviews");
  return { title: t("title"), description: t("description") };
}

async function Reviews() {
  const [t, format, reviews] = await Promise.all([getTranslations(), getFormatter(), getReviews(50)]);
  if (!reviews) return <Unavailable>{t("Common.unavailable")}</Unavailable>;

  return (
    <>
      {reviews.averageRating !== null && (
        <p className="flex items-center gap-3 text-lg">
          <Stars value={reviews.averageRating} label={t("Reviews.ratingValue", { value: reviews.averageRating })} />
          {t("Reviews.summary", {
            average: format.number(reviews.averageRating, { maximumFractionDigits: 1 }),
            total: reviews.total,
          })}
        </p>
      )}
      <ReviewList reviews={reviews.items} />
    </>
  );
}

export default async function ReviewsPage() {
  const t = await getTranslations("Reviews");

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-12">
      <PageHeader title={t("title")} description={t("description")} />
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>{t("formTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<Skeleton className="h-64" />}>
            <ReviewFormGate>
              <ReviewForm />
            </ReviewFormGate>
          </Suspense>
        </CardContent>
      </Card>
      <Suspense
        fallback={
          <>
            <Skeleton className="h-7 w-56" />
            <ReviewListSkeleton />
          </>
        }
      >
        <Reviews />
      </Suspense>
    </main>
  );
}
