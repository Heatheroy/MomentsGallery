CREATE TABLE `gift_salt` (
	`day` integer PRIMARY KEY NOT NULL,
	`salt` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `gifts` (
	`id` text PRIMARY KEY NOT NULL,
	`day` integer NOT NULL,
	`sender` text NOT NULL,
	`remove_hash` text NOT NULL,
	`size` integer NOT NULL,
	`expires` integer NOT NULL,
	`state` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `gifts_day_sender` ON `gifts` (`day`,`sender`);--> statement-breakpoint
CREATE INDEX `gifts_expires` ON `gifts` (`expires`);