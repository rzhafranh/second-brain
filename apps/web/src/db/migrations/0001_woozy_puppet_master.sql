CREATE TABLE `active_timer` (
	`id` text PRIMARY KEY NOT NULL,
	`started_at` text NOT NULL,
	`tag_id` text NOT NULL,
	`task_id` text,
	`project_id` text,
	`area_id` text,
	`note` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `single_active_timer` ON `active_timer` ((1));--> statement-breakpoint
CREATE TABLE `day_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`blocks` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tag_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`color` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "category_kind" CHECK("tag_categories"."kind" IN ('productive','maintenance','rest','wasted','neutral'))
);
--> statement-breakpoint
CREATE TABLE `tags` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`category_id` text NOT NULL,
	`color` text NOT NULL,
	`icon` text,
	`description` text,
	`activities` text DEFAULT '[]' NOT NULL,
	`default_duration_min` integer,
	`archived_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `tag_categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "tag_duration" CHECK("tags"."default_duration_min" IS NULL OR ("tags"."default_duration_min" > 0 AND "tags"."default_duration_min" % 10 = 0))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tags_name_unique` ON `tags` (`name`);--> statement-breakpoint
CREATE TABLE `time_blocks` (
	`id` text PRIMARY KEY NOT NULL,
	`layer` text NOT NULL,
	`tag_id` text NOT NULL,
	`start_at` text NOT NULL,
	`end_at` text NOT NULL,
	`title` text,
	`note` text,
	`task_id` text,
	`project_id` text,
	`area_id` text,
	`split_group_id` text,
	`source` text DEFAULT 'manual' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "block_layer" CHECK("time_blocks"."layer" IN ('plan','actual')),
	CONSTRAINT "block_source" CHECK("time_blocks"."source" IN ('manual','timer','template','copy')),
	CONSTRAINT "block_time" CHECK(length("time_blocks"."start_at") = 24 AND length("time_blocks"."end_at") = 24 AND strftime('%Y-%m-%dT%H:%M:%fZ', "time_blocks"."start_at") IS NOT NULL AND strftime('%Y-%m-%dT%H:%M:%fZ', "time_blocks"."end_at") IS NOT NULL AND strftime('%Y-%m-%dT%H:%M:%fZ', "time_blocks"."start_at") = "time_blocks"."start_at" AND strftime('%Y-%m-%dT%H:%M:%fZ', "time_blocks"."end_at") = "time_blocks"."end_at" AND unixepoch("time_blocks"."start_at") % 600 = 0 AND unixepoch("time_blocks"."end_at") % 600 = 0 AND substr("time_blocks"."start_at",21,3) = '000' AND substr("time_blocks"."end_at",21,3) = '000' AND "time_blocks"."end_at" > "time_blocks"."start_at")
);
--> statement-breakpoint
CREATE INDEX `blocks_layer_start` ON `time_blocks` (`layer`,`start_at`);--> statement-breakpoint
CREATE INDEX `blocks_end` ON `time_blocks` (`end_at`);--> statement-breakpoint
CREATE INDEX `blocks_tag` ON `time_blocks` (`tag_id`);--> statement-breakpoint
CREATE INDEX `blocks_task` ON `time_blocks` (`task_id`);--> statement-breakpoint
CREATE INDEX `blocks_project` ON `time_blocks` (`project_id`);--> statement-breakpoint
CREATE INDEX `blocks_split` ON `time_blocks` (`split_group_id`);--> statement-breakpoint
CREATE TABLE `time_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`subject_type` text NOT NULL,
	`subject_id` text NOT NULL,
	`rule` text NOT NULL,
	`minutes` integer NOT NULL,
	`period` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "rule_values" CHECK("time_rules"."subject_type" IN ('tag','category') AND "time_rules"."rule" IN ('at_least','at_most') AND "time_rules"."period" IN ('day','week') AND "time_rules"."minutes" >= 0 AND "time_rules"."active" IN (0,1))
);
--> statement-breakpoint
CREATE TRIGGER time_blocks_no_overlap_insert BEFORE INSERT ON time_blocks
WHEN EXISTS (SELECT 1 FROM time_blocks WHERE layer = NEW.layer AND start_at < NEW.end_at AND end_at > NEW.start_at)
BEGIN SELECT RAISE(ABORT, 'BLOCK_OVERLAP'); END;
--> statement-breakpoint
CREATE TRIGGER time_blocks_no_overlap_update BEFORE UPDATE ON time_blocks
WHEN EXISTS (SELECT 1 FROM time_blocks WHERE id <> OLD.id AND layer = NEW.layer AND start_at < NEW.end_at AND end_at > NEW.start_at)
BEGIN SELECT RAISE(ABORT, 'BLOCK_OVERLAP'); END;
