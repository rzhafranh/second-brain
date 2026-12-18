CREATE TABLE `streak_days` (
	`date` text PRIMARY KEY NOT NULL,
	`qualified` integer NOT NULL,
	`qualified_at` text,
	`rule_preset_id` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `streak_presets` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`gate` text NOT NULL,
	`is_on` integer DEFAULT false NOT NULL,
	`conditions` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "streak_gate" CHECK("streak_presets"."gate" IN ('and','or'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_active_streak_preset` ON `streak_presets` (`is_on`) WHERE "streak_presets"."is_on"=1;--> statement-breakpoint
CREATE TABLE `streak_rule_history` (
	`id` text PRIMARY KEY NOT NULL,
	`effective_from` text NOT NULL,
	`preset_id` text,
	`snapshot` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `streak_effective` ON `streak_rule_history` (`effective_from`);--> statement-breakpoint
CREATE TABLE `streak_state` (
	`id` text PRIMARY KEY NOT NULL,
	`processed_through` text NOT NULL,
	`value` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
