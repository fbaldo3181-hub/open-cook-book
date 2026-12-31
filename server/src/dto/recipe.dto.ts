import { Step, Recipe } from '../database/schema.js';
import { IngredientsQuantityDto } from './ingredientQuantity.dto.js';

export interface RecipeDto extends Omit<
  Recipe,
  'ingredients' | 'steps' | 'id' | 'createdDate' | 'updatedDate' | 'deletedDate'
> {
  ingredients: IngredientsQuantityDto[];
  steps: Partial<Step>[];
}
