CREATE TABLE "reminder_time" (
	"user_id" text PRIMARY KEY NOT NULL,
	"time" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "reminder_time" ADD CONSTRAINT "reminder_time_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;