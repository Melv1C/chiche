CREATE TABLE "event" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "event_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"goal_id" uuid NOT NULL,
	"other_goal_ids" uuid[] DEFAULT '{}' NOT NULL,
	"kind" text NOT NULL,
	"period" date,
	"target" integer,
	"previous_target" integer,
	"badge" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "event_goalId_period_unique" UNIQUE("goal_id","period")
);
--> statement-breakpoint
ALTER TABLE "event" ADD CONSTRAINT "event_goal_id_goal_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goal"("id") ON DELETE cascade ON UPDATE no action;