CREATE TABLE `gift_mail` (
	`request_hash` text PRIMARY KEY NOT NULL,
	`owner_hash` text NOT NULL,
	`recipient_hash` text NOT NULL,
	`gift_id` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `gift_mail_created` ON `gift_mail` (`created`);--> statement-breakpoint
CREATE INDEX `gift_mail_sender` ON `gift_mail` (`owner_hash`,`created`);--> statement-breakpoint
CREATE INDEX `gift_mail_recipient` ON `gift_mail` (`recipient_hash`,`created`);--> statement-breakpoint
CREATE INDEX `gift_mail_gift` ON `gift_mail` (`gift_id`,`created`);