ALTER TABLE `school_schedule` ADD `created_at` text NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `school_schedule_date_unique` ON `school_schedule` (`date`);