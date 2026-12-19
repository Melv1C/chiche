CREATE TABLE "entry" (
	"goal_id" uuid NOT NULL,
	"day" date NOT NULL,
	"amount" integer NOT NULL,
	CONSTRAINT "entry_goal_id_day_pk" PRIMARY KEY("goal_id","day")
);
--> statement-breakpoint
CREATE TABLE "goal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"unit" text NOT NULL,
	"rhythm" text NOT NULL,
	"visibility" text NOT NULL,
	"direction" text DEFAULT 'more' NOT NULL,
	"start_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "goal_target" (
	"goal_id" uuid NOT NULL,
	"applies_from" date NOT NULL,
	"target" integer NOT NULL,
	CONSTRAINT "goal_target_goal_id_applies_from_pk" PRIMARY KEY("goal_id","applies_from")
);
--> statement-breakpoint
ALTER TABLE "entry" ADD CONSTRAINT "entry_goal_id_goal_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goal"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal" ADD CONSTRAINT "goal_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_target" ADD CONSTRAINT "goal_target_goal_id_goal_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goal"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "goal_user_id_index" ON "goal" USING btree ("user_id");