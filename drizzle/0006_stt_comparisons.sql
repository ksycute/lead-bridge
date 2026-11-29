CREATE TABLE `stt_comparisons` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`note_id` integer NOT NULL,
	`rtzr_text` text,
	`rtzr_error` text,
	`rtzr_ms` integer,
	`openai_text` text,
	`openai_error` text,
	`openai_ms` integer,
	`verdict` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`note_id`) REFERENCES `notes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `stt_comparisons_note_idx` ON `stt_comparisons` (`note_id`);