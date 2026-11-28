CREATE TABLE `community_media` (
	`id` text PRIMARY KEY NOT NULL,
	`post_id` text,
	FOREIGN KEY (`id`) REFERENCES `account_files`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`post_id`) REFERENCES `community_posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `community_media_post` ON `community_media` (`post_id`);--> statement-breakpoint
ALTER TABLE `community_posts` ADD `kind` text DEFAULT 'post' NOT NULL;--> statement-breakpoint
ALTER TABLE `community_posts` ADD `mood` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `community_posts` ADD `occurred_on` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `community_posts` ADD `photos_json` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `community_posts` ADD `pinned` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `community_profiles` ADD `bio` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `community_profiles` ADD `interests_json` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `community_profiles` ADD `status_text` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `community_profiles` ADD `mood` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `community_profiles` ADD `theme` text DEFAULT 'sunny' NOT NULL;--> statement-breakpoint
ALTER TABLE `community_profiles` ADD `profile_audience` text DEFAULT 'private' NOT NULL;--> statement-breakpoint
ALTER TABLE `community_profiles` ADD `updated_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `community_profiles` ADD `avatar_id` text REFERENCES account_files(id);--> statement-breakpoint
ALTER TABLE `community_profiles` ADD `cover_id` text REFERENCES account_files(id);