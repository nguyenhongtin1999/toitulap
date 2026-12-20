CREATE TABLE `account_sessions` (
	`account_id` text NOT NULL,
	`auth_time` integer NOT NULL,
	`label` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`last_seen` integer NOT NULL,
	`revoked_at` integer,
	PRIMARY KEY(`account_id`, `auth_time`),
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `account_sessions_seen` ON `account_sessions` (`account_id`,`last_seen`);