CREATE TABLE `federal_holidays` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`date` text NOT NULL,
	`year` integer NOT NULL,
	`is_paid` integer DEFAULT true
);
--> statement-breakpoint
CREATE TABLE `nannies` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`share_id` text NOT NULL,
	`name` text NOT NULL,
	`hourly_rate_single_child` real NOT NULL,
	`hourly_rate_two_children` real NOT NULL,
	`default_weekly_hours` integer DEFAULT 40,
	`start_date` text,
	`allowed_pto_days` integer DEFAULT 10,
	`allowed_sick_days` integer DEFAULT 5,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `nannies_share_id_unique` ON `nannies` (`share_id`);--> statement-breakpoint
CREATE TABLE `school_schedule` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`date` text NOT NULL,
	`type` text NOT NULL,
	`notes` text
);
--> statement-breakpoint
CREATE TABLE `time_entries` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nanny_id` integer NOT NULL,
	`date` text NOT NULL,
	`hours_worked` real NOT NULL,
	`child_count` integer NOT NULL,
	`notes` text,
	FOREIGN KEY (`nanny_id`) REFERENCES `nannies`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `time_off` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nanny_id` integer NOT NULL,
	`date` text NOT NULL,
	`type` text NOT NULL,
	`is_paid` integer NOT NULL,
	`notes` text,
	FOREIGN KEY (`nanny_id`) REFERENCES `nannies`(`id`) ON UPDATE no action ON DELETE no action
);
