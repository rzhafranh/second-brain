CREATE TABLE `sample_rows` (
	`table_name` text NOT NULL,
	`source_id` text NOT NULL,
	`row_id` text NOT NULL,
	`owned` integer NOT NULL,
	`fingerprint` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sample_source` ON `sample_rows` (`table_name`,`source_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `sample_row` ON `sample_rows` (`table_name`,`row_id`);