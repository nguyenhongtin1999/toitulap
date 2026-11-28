CREATE TABLE `editorial_authenticators` (
	`subject` text PRIMARY KEY NOT NULL,
	`sealed_secret` text NOT NULL,
	`setup_until` integer NOT NULL,
	`enabled_at` integer,
	`last_step` integer DEFAULT -1 NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`window_until` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `editorial_drafts` (
	`content_key` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`entry_json` text NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `editorial_releases` (
	`content_key` text NOT NULL,
	`revision` integer NOT NULL,
	`entry_json` text NOT NULL,
	`image_id` text,
	`action` text NOT NULL,
	`restored_from` integer,
	`published_at` integer NOT NULL,
	`actor` text NOT NULL,
	PRIMARY KEY(`content_key`, `revision`)
);
--> statement-breakpoint
CREATE INDEX `editorial_releases_image` ON `editorial_releases` (`content_key`,`image_id`);