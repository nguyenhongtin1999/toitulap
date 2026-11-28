CREATE TABLE `community_activity_reads` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`channel` text NOT NULL,
	`seen_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `community_activity_read_once` ON `community_activity_reads` (`account_id`,`channel`);--> statement-breakpoint
CREATE TABLE `community_group_members` (
	`id` text PRIMARY KEY NOT NULL,
	`group_id` text NOT NULL,
	`account_id` text NOT NULL,
	`joined_at` integer NOT NULL,
	FOREIGN KEY (`group_id`) REFERENCES `community_groups`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`account_id`) REFERENCES `community_profiles`(`account_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `community_group_members_once` ON `community_group_members` (`group_id`,`account_id`);--> statement-breakpoint
CREATE INDEX `community_group_members_account` ON `community_group_members` (`account_id`,`group_id`);--> statement-breakpoint
CREATE TABLE `community_groups` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`join_code` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `community_profiles`(`account_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `community_group_code` ON `community_groups` (`join_code`);--> statement-breakpoint
CREATE TABLE `community_presence` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`connection_id` text NOT NULL,
	`seen_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `community_profiles`(`account_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `community_presence_connection` ON `community_presence` (`account_id`,`connection_id`);--> statement-breakpoint
CREATE INDEX `community_presence_seen` ON `community_presence` (`seen_at`,`account_id`);--> statement-breakpoint
ALTER TABLE `community_posts` ADD `group_id` text REFERENCES community_groups(id) ON DELETE cascade;--> statement-breakpoint
CREATE INDEX `community_posts_group_date` ON `community_posts` (`group_id`,`created_at`);--> statement-breakpoint
ALTER TABLE `community_profiles` ADD `show_activity` integer DEFAULT 1 NOT NULL;
