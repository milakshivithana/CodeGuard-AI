ALTER TABLE "repositories" ADD COLUMN "min_severity" text DEFAULT 'low' NOT NULL;--> statement-breakpoint
ALTER TABLE "repositories" ADD COLUMN "ignore_patterns" text[] DEFAULT '{}' NOT NULL;