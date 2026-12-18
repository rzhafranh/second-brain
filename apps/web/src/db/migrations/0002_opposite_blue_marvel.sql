CREATE TABLE `areas` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`icon` text,
	`archived_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`status` text DEFAULT 'planning' NOT NULL,
	`area_id` text,
	`start_date` text,
	`due_date` text,
	`archived_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`area_id`) REFERENCES `areas`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `task_checklist_items` (
	`id` text PRIMARY KEY NOT NULL,
	`task_id` text NOT NULL,
	`text` text NOT NULL,
	`done` integer DEFAULT false NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `task_series` (
	`id` text PRIMARY KEY NOT NULL,
	`frequency` text NOT NULL,
	`weekdays` text NOT NULL,
	`until` text,
	`generated_through` text NOT NULL,
	`ended_at` text,
	`template` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'inbox' NOT NULL,
	`priority` text DEFAULT 'medium' NOT NULL,
	`due_date` text,
	`completed_at` text,
	`parent_task_id` text,
	`estimate_min` integer,
	`project_id` text,
	`area_id` text,
	`series_id` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`archived_at` text,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`area_id`) REFERENCES `areas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`series_id`) REFERENCES `task_series`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "task_status" CHECK("tasks"."status" IN ('inbox','in_progress','hold','completed','canceled') AND "tasks"."priority" IN ('low','medium','high') AND (("tasks"."status" = 'completed' AND "tasks"."completed_at" IS NOT NULL) OR ("tasks"."status" <> 'completed' AND "tasks"."completed_at" IS NULL))),
	CONSTRAINT "task_estimate" CHECK("tasks"."estimate_min" IS NULL OR ("tasks"."estimate_min" > 0 AND "tasks"."estimate_min" % 10 = 0))
);
--> statement-breakpoint
CREATE INDEX `tasks_parent` ON `tasks` (`parent_task_id`);--> statement-breakpoint
CREATE INDEX `tasks_due` ON `tasks` (`due_date`);--> statement-breakpoint
CREATE INDEX `tasks_series` ON `tasks` (`series_id`);