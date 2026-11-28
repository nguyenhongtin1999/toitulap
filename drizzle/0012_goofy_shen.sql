CREATE TABLE `cms_guide_items` (
	`id` text PRIMARY KEY NOT NULL,
	`area` text NOT NULL,
	`category` text NOT NULL,
	`title` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `cms_guide_items_area` ON `cms_guide_items` (`area`);