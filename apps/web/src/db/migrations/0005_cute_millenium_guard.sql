CREATE VIRTUAL TABLE journal_fts USING fts5(entry_id UNINDEXED, title, body_md, sections);
--> statement-breakpoint
CREATE TABLE `journal_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`date` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`mood` text NOT NULL,
	`sections` text NOT NULL,
	`body_md` text DEFAULT '' NOT NULL,
	`project_id` text,
	`area_id` text,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`area_id`) REFERENCES `areas`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `journal_entries_date_unique` ON `journal_entries` (`date`);--> statement-breakpoint
CREATE INDEX `journal_deleted` ON `journal_entries` (`deleted_at`);--> statement-breakpoint
CREATE TABLE `journal_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`sections` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`period_start` text NOT NULL,
	`period_end` text NOT NULL,
	`reflection_md` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "review_type" CHECK("reviews"."type" IN ('week','month') AND "reviews"."period_end" >= "reviews"."period_start")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `review_period` ON `reviews` (`type`,`period_start`);
