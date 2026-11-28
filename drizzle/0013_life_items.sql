CREATE TABLE `life_items` (
	`account_id` text NOT NULL,
	`space` text NOT NULL,
	`id` text NOT NULL,
	`kind` text NOT NULL,
	`day` text,
	`data_json` text NOT NULL,
	`deleted` integer DEFAULT 0 NOT NULL,
	`seq` integer NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`account_id`, `space`, `id`),
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `life_items_changes` ON `life_items` (`account_id`,`space`,`seq`);--> statement-breakpoint
CREATE INDEX `life_items_seq` ON `life_items` (`account_id`,`seq`);