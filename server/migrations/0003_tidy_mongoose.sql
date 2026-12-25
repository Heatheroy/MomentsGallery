CREATE TABLE `favorites` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`object_key` text,
	`created` integer NOT NULL,
	PRIMARY KEY(`owner`, `id`)
);
