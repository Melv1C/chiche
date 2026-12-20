CREATE TABLE "reminder" (
	"user_id" text PRIMARY KEY NOT NULL,
	"last_sent_on" date NOT NULL
);
--> statement-breakpoint
ALTER TABLE "reminder" ADD CONSTRAINT "reminder_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;