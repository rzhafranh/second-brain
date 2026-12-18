CREATE VIRTUAL TABLE resources_fts USING fts5(resource_id UNINDEXED, name, description, notes_md, tags, tokenize='unicode61 remove_diacritics 2');
--> statement-breakpoint
CREATE TABLE `resource_tags` (
	`id` text PRIMARY KEY NOT NULL,
	`resource_id` text NOT NULL,
	`tag_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`resource_id`) REFERENCES `resources`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `tags_free`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `resource_tag_unique` ON `resource_tags` (`resource_id`,`tag_id`);--> statement-breakpoint
CREATE TABLE `resource_types` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`color` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `resource_types_name_unique` ON `resource_types` (`name`);--> statement-breakpoint
CREATE TABLE `resources` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`url` text,
	`domain` text,
	`description` text DEFAULT '' NOT NULL,
	`type_id` text,
	`status` text DEFAULT 'not_reviewed' NOT NULL,
	`pinned` integer DEFAULT false NOT NULL,
	`notes_md` text DEFAULT '' NOT NULL,
	`added_date` text NOT NULL,
	`project_id` text,
	`area_id` text,
	`archived_at` text,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`type_id`) REFERENCES `resource_types`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`area_id`) REFERENCES `areas`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "resource_status" CHECK("resources"."status" IN ('inbox','not_reviewed','in_reviewing','reviewed') AND "resources"."pinned" IN (0,1))
);
--> statement-breakpoint
CREATE INDEX `resource_url` ON `resources` (`url`);--> statement-breakpoint
CREATE INDEX `resource_date` ON `resources` (`added_date`);--> statement-breakpoint
CREATE TABLE `tags_free` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tags_free_name_unique` ON `tags_free` (`name`);
