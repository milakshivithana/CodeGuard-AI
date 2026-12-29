CREATE TABLE "findings" (
	"id" serial PRIMARY KEY NOT NULL,
	"review_id" integer NOT NULL,
	"file" text NOT NULL,
	"line" integer NOT NULL,
	"category" text NOT NULL,
	"severity" text NOT NULL,
	"issue_type" text NOT NULL,
	"title" text NOT NULL,
	"explanation" text NOT NULL,
	"suggestion" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "findings" ADD CONSTRAINT "findings_review_id_reviews_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;