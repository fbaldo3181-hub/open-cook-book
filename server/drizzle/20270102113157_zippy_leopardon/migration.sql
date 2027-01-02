PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_recipe` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`title` text NOT NULL UNIQUE,
	`preparationTime` integer DEFAULT 0,
	`cookingTime` integer DEFAULT 0,
	`difficulty` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_recipe`(`id`, `title`, `preparationTime`, `cookingTime`, `difficulty`, `createdAt`, `updatedAt`) SELECT `id`, `title`, `preparationTime`, `cookingTime`, `difficulty`, `createdAt`, `updatedAt` FROM `recipe`;--> statement-breakpoint
DROP TABLE `recipe`;--> statement-breakpoint
ALTER TABLE `__new_recipe` RENAME TO `recipe`;--> statement-breakpoint
PRAGMA foreign_keys=ON;