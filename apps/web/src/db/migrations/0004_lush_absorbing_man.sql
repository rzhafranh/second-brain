CREATE TABLE `activity_log` (
	`id` text PRIMARY KEY NOT NULL,
	`at` text NOT NULL,
	`local_date` text NOT NULL,
	`type` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "activity_type" CHECK("activity_log"."type" IN ('time_block','timer','task_done','habit_log','journal_save','transaction_add','resource_change','app_open'))
);
--> statement-breakpoint
CREATE INDEX `activity_date_type` ON `activity_log` (`local_date`,`type`);--> statement-breakpoint
CREATE TABLE `habit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`habit_id` text NOT NULL,
	`date` text NOT NULL,
	`value` real,
	`source` text NOT NULL,
	`completed` integer,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "habit_log_source" CHECK("habit_logs"."source" IN ('manual','auto') AND ("habit_logs"."value" IS NULL OR "habit_logs"."value" >= 0))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `habit_log_unique` ON `habit_logs` (`habit_id`,`date`);--> statement-breakpoint
CREATE INDEX `habit_log_date` ON `habit_logs` (`date`);--> statement-breakpoint
CREATE TABLE `habit_tags` (
	`id` text PRIMARY KEY NOT NULL,
	`habit_id` text NOT NULL,
	`tag_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `habit_tag_unique` ON `habit_tags` (`habit_id`,`tag_id`);--> statement-breakpoint
CREATE TABLE `habits` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`target_value` real,
	`unit` text,
	`schedule_days` text NOT NULL,
	`area_id` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`archived_at` text,
	`builtin` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`area_id`) REFERENCES `areas`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "habit_type_target" CHECK("habits"."type" IN ('check','number','duration') AND ("habits"."type" = 'check' OR "habits"."target_value" > 0))
);
