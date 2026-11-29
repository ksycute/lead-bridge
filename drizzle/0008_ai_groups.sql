CREATE TABLE `ai_group_members` (
	`group_id` integer NOT NULL,
	`person_id` integer NOT NULL,
	PRIMARY KEY(`group_id`, `person_id`),
	FOREIGN KEY (`group_id`) REFERENCES `ai_groups`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`person_id`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `ai_groups` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`axis` text NOT NULL,
	`name` text NOT NULL,
	`reason` text NOT NULL,
	`position` integer NOT NULL
);
