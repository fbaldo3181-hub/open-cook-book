CREATE TABLE `ingredient` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`name` text NOT NULL UNIQUE,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `ingredients_quantity` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`ingredientId` integer NOT NULL,
	`quantity` real NOT NULL,
	`unitId` integer NOT NULL,
	`recipeId` integer NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT `fk_ingredients_quantity_ingredientId_ingredient_id_fk` FOREIGN KEY (`ingredientId`) REFERENCES `ingredient`(`id`),
	CONSTRAINT `fk_ingredients_quantity_unitId_unit_id_fk` FOREIGN KEY (`unitId`) REFERENCES `unit`(`id`),
	CONSTRAINT `fk_ingredients_quantity_recipeId_recipe_id_fk` FOREIGN KEY (`recipeId`) REFERENCES `recipe`(`id`)
);
--> statement-breakpoint
CREATE TABLE `photo` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`name` text NOT NULL,
	`label` text NOT NULL,
	`url` text(1000) NOT NULL,
	`recipeId` integer,
	CONSTRAINT `fk_photo_recipeId_recipe_id_fk` FOREIGN KEY (`recipeId`) REFERENCES `recipe`(`id`)
);
--> statement-breakpoint
CREATE TABLE `recipe` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`title` text NOT NULL UNIQUE,
	`preparationTime` integer NOT NULL,
	`cookingTime` integer NOT NULL,
	`difficulty` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `step` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`position` integer NOT NULL,
	`text` text NOT NULL,
	`recipeId` integer,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT `fk_step_recipeId_recipe_id_fk` FOREIGN KEY (`recipeId`) REFERENCES `recipe`(`id`)
);
--> statement-breakpoint
CREATE TABLE `unit` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`label` text NOT NULL UNIQUE,
	`slug` text NOT NULL UNIQUE,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL
);
