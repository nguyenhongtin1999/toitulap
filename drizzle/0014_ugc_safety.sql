CREATE TABLE `community_blocks` (
	`blocker_id` text NOT NULL,
	`blocked_id` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`blocker_id`, `blocked_id`),
	FOREIGN KEY (`blocker_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`blocked_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `community_blocks_blocked` ON `community_blocks` (`blocked_id`,`blocker_id`);--> statement-breakpoint
CREATE TABLE `community_terms` (
	`account_id` text PRIMARY KEY NOT NULL,
	`version` text NOT NULL,
	`accepted_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `community_reports` ADD `target_kind` text DEFAULT 'post' NOT NULL;--> statement-breakpoint
ALTER TABLE `community_reports` ADD `target_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `community_reports_target_once` ON `community_reports` (`target_kind`,`target_id`,`reporter_id`);
