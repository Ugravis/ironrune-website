CREATE TABLE "banned_tags" (
	"tag" text PRIMARY KEY NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "game_sessions" ADD COLUMN "tag_hidden" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "banned_tags" ADD CONSTRAINT "banned_tags_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;