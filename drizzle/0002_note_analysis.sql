ALTER TABLE `notes` ADD `summary` text;--> statement-breakpoint
ALTER TABLE `notes` ADD `analysis_status` text DEFAULT 'skipped' NOT NULL;--> statement-breakpoint
ALTER TABLE `notes` ADD `proposal` text;--> statement-breakpoint
ALTER TABLE `notes` ADD `analysis_error` text;