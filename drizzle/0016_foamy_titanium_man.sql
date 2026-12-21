CREATE TABLE "closed_wrapped" (
	"user_id" text PRIMARY KEY NOT NULL,
	"month" date NOT NULL
);
--> statement-breakpoint
ALTER TABLE "closed_wrapped" ADD CONSTRAINT "closed_wrapped_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;