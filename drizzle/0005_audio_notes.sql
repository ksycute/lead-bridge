CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `notes` ADD `audio_file` text;--> statement-breakpoint
ALTER TABLE `notes` ADD `audio_mime_type` text;--> statement-breakpoint
ALTER TABLE `notes` ADD `transcription_status` text;--> statement-breakpoint
ALTER TABLE `notes` ADD `transcription_error` text;