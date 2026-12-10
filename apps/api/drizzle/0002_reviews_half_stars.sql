ALTER TABLE "reviews" DROP CONSTRAINT "reviews_rating_check";--> statement-breakpoint
-- Ratings move from whole stars (1-5) to half-star points (1-10).
UPDATE "reviews" SET "rating" = "rating" * 2;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_rating_check" CHECK ("reviews"."rating" between 1 and 10);
