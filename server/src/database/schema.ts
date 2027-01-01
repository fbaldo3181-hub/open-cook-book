import { integer, sqliteTable, real, text } from 'drizzle-orm/sqlite-core';

import { Difficulty } from '../constants.js';
import { sql } from 'drizzle-orm';

// Équivalent de l'abstract class `Timestamp` (à adapter si elle contient autre chose,
// par exemple un deletedAt).
const timestamps = {
  createdAt: integer('createdAt', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`)
    .$onUpdate(() => new Date()),
};

export const ingredients = sqliteTable('ingredient', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  ...timestamps,
});

export const units = sqliteTable('unit', {
  id: integer().primaryKey({ autoIncrement: true }),
  label: text('label').notNull().unique(),
  slug: text('slug').notNull().unique(),
  ...timestamps,
});

export const recipes = sqliteTable('recipe', {
  id: integer().primaryKey({ autoIncrement: true }),
  title: text('title').notNull().unique(),
  preparationTime: integer('preparationTime').notNull(),
  cookingTime: integer('cookingTime').notNull(),
  difficulty: text('difficulty').$type<Difficulty>(),
  ...timestamps,
});

export const ingredientsQuantities = sqliteTable('ingredients_quantity', {
  id: integer().primaryKey({ autoIncrement: true }),
  ingredientId: integer('ingredientId')
    .notNull()
    .references(() => ingredients.id),
  quantity: real('quantity').notNull(),
  unitId: integer('unitId')
    .notNull()
    .references(() => units.id),
  recipeId: integer('recipeId')
    .notNull()
    .references(() => recipes.id),
  ...timestamps,
});

export const steps = sqliteTable('step', {
  id: integer().primaryKey({ autoIncrement: true }),
  position: integer('position').notNull(),
  text: text('text').notNull(),
  recipeId: integer('recipeId').references(() => recipes.id),
  ...timestamps,
});

export const photos = sqliteTable('photo', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  label: text('label').notNull(),
  url: text('url', { length: 1000 }).notNull(),
  recipeId: integer('recipeId').references(() => recipes.id),
});

export type Step = typeof steps.$inferSelect;
export type Photo = typeof photos.$inferSelect;
export type Ingredient = typeof ingredients.$inferSelect;
export type Unit = typeof units.$inferSelect;
export type Recipe = typeof recipes.$inferSelect;
export type IngredientsQuantity = typeof ingredientsQuantities.$inferSelect;
export type Timestamps = typeof timestamps;

export const settings = sqliteTable('settings', {
  id: integer().primaryKey({ autoIncrement: true }),
  language: text('language'),
});
