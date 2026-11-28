CREATE TABLE `account_uploads` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`object_key` text NOT NULL,
	`state` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `account_uploads_owner_state` ON `account_uploads` (`account_id`,`state`);--> statement-breakpoint
ALTER TABLE `account_deletions` ADD `prepared` integer DEFAULT 0 NOT NULL;