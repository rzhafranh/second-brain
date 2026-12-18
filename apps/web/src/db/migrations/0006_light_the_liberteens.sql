CREATE TABLE `auto_reserved_log` (
	`month` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`amount_edited_by_user` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "reserved_status" CHECK("auto_reserved_log"."status" IN ('active','skipped','user_deleted'))
);
--> statement-breakpoint
CREATE TABLE `budgets` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text NOT NULL,
	`year_month` text,
	`amount_idr` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `expense_categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "budget_amount" CHECK("budgets"."amount_idr" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `budget_category_month` ON `budgets` (`category_id`,coalesce("year_month",'default'));--> statement-breakpoint
CREATE TABLE `expense_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`color` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `expense_categories_name_unique` ON `expense_categories` (`name`);--> statement-breakpoint
CREATE TABLE `transaction_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`transaction_id` text NOT NULL,
	`category_id` text NOT NULL,
	`is_primary` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `expense_categories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `transaction_category_unique` ON `transaction_categories` (`transaction_id`,`category_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `transaction_primary` ON `transaction_categories` (`transaction_id`) WHERE "transaction_categories"."is_primary"=1;--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`date` text NOT NULL,
	`flow` text NOT NULL,
	`amount_idr` integer NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`project_id` text,
	`area_id` text,
	`time_block_id` text,
	`is_auto_reserved` integer DEFAULT false NOT NULL,
	`auto_reserved_for_month` text,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`area_id`) REFERENCES `areas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`time_block_id`) REFERENCES `time_blocks`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "transaction_values" CHECK("transactions"."flow" IN ('income','outcome','reserved') AND "transactions"."amount_idr" > 0 AND ("transactions"."is_auto_reserved"=0 OR ("transactions"."flow"='reserved' AND "transactions"."auto_reserved_for_month" IS NOT NULL)))
);
--> statement-breakpoint
CREATE INDEX `transaction_date` ON `transactions` (`date`);--> statement-breakpoint
CREATE UNIQUE INDEX `auto_reserved_month` ON `transactions` (`auto_reserved_for_month`);
