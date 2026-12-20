CREATE TABLE "goal_group" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	CONSTRAINT "goal_group_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "goal" ADD COLUMN "group_id" uuid;--> statement-breakpoint
ALTER TABLE "goal" ADD CONSTRAINT "goal_group_id_goal_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."goal_group"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "goal_group_id_index" ON "goal" USING btree ("group_id");