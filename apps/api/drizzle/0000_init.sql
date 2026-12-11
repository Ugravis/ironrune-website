CREATE TABLE "cabinets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"api_key_hash" text NOT NULL,
	"last_seen_at" timestamp with time zone,
	"status" text DEFAULT 'idle' NOT NULL,
	"current_session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cabinets_name_unique" UNIQUE("name"),
	CONSTRAINT "cabinets_apiKeyHash_unique" UNIQUE("api_key_hash")
);
--> statement-breakpoint
CREATE TABLE "game_config" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"level_run_id" uuid NOT NULL,
	"t_ms" integer NOT NULL,
	"type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_sessions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"cabinet_id" uuid NOT NULL,
	"player_tag" text,
	"final_score" integer,
	"outcome" text,
	"game_version" text NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "level_runs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"session_id" uuid NOT NULL,
	"level" text NOT NULL,
	"outcome" text,
	"score" integer,
	"duration_ms" integer,
	"damage_dealt" integer,
	"damage_taken" integer,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "position_samples" (
	"level_run_id" uuid NOT NULL,
	"t_ms" integer NOT NULL,
	"x" real NOT NULL,
	"y" real NOT NULL,
	"z" real NOT NULL,
	CONSTRAINT "position_samples_level_run_id_t_ms_pk" PRIMARY KEY("level_run_id","t_ms")
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid,
	"rating" smallint NOT NULL,
	"body" text NOT NULL,
	"locale" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reviews_rating_check" CHECK ("reviews"."rating" between 1 and 5)
);
--> statement-breakpoint
ALTER TABLE "game_events" ADD CONSTRAINT "game_events_level_run_id_level_runs_id_fk" FOREIGN KEY ("level_run_id") REFERENCES "public"."level_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_cabinet_id_cabinets_id_fk" FOREIGN KEY ("cabinet_id") REFERENCES "public"."cabinets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "level_runs" ADD CONSTRAINT "level_runs_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "position_samples" ADD CONSTRAINT "position_samples_level_run_id_level_runs_id_fk" FOREIGN KEY ("level_run_id") REFERENCES "public"."level_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "game_events_level_run_id_idx" ON "game_events" USING btree ("level_run_id");--> statement-breakpoint
CREATE INDEX "game_events_type_idx" ON "game_events" USING btree ("type");--> statement-breakpoint
CREATE INDEX "game_sessions_leaderboard_idx" ON "game_sessions" USING btree ("final_score" DESC NULLS LAST,"ended_at") WHERE "game_sessions"."player_tag" is not null and "game_sessions"."final_score" is not null;--> statement-breakpoint
CREATE INDEX "game_sessions_started_at_idx" ON "game_sessions" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "game_sessions_cabinet_id_idx" ON "game_sessions" USING btree ("cabinet_id");--> statement-breakpoint
CREATE INDEX "level_runs_leaderboard_idx" ON "level_runs" USING btree ("level","score" DESC NULLS LAST) WHERE "level_runs"."score" is not null;--> statement-breakpoint
CREATE INDEX "level_runs_session_id_idx" ON "level_runs" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "level_runs_started_at_idx" ON "level_runs" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "reviews_status_created_at_idx" ON "reviews" USING btree ("status","created_at");