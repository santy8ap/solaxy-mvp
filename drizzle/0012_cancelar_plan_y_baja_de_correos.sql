CREATE TABLE `email_preference` (
	`user_id` text PRIMARY KEY NOT NULL,
	`reminders_off_at` integer,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `plan_subscription` ADD `cancel_requested_at` integer;