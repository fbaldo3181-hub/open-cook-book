import { defineRelations } from 'drizzle-orm';

import * as schema from './schema.js';

export const relations = defineRelations(schema, (r) => ({
  recipes: {
    ingredients: r.many.ingredientsQuantities(),
    steps: r.many.steps(),
    photos: r.many.photos(),
  },
  ingredients: {
    ingredientsQuantity: r.many.ingredientsQuantities(),
  },
  units: {
    ingredientsQuantity: r.many.ingredientsQuantities(),
  },
  ingredientsQuantities: {
    ingredient: r.one.ingredients({
      from: r.ingredientsQuantities.ingredientId,
      to: r.ingredients.id,
      optional: false,
    }),
    unit: r.one.units({
      from: r.ingredientsQuantities.unitId,
      to: r.units.id,
      optional: false,
    }),
    recipe: r.one.recipes({
      from: r.ingredientsQuantities.recipeId,
      to: r.recipes.id,
      optional: false,
    }),
  },
  steps: {
    recipe: r.one.recipes({
      from: r.steps.recipeId,
      to: r.recipes.id,
    }),
  },
  photos: {
    recipe: r.one.recipes({
      from: r.photos.recipeId,
      to: r.recipes.id,
    }),
  },
}));
