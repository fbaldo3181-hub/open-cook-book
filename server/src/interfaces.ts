export interface RecipeWithRelations {
  id: number;
  title: string;
  preparationTime: number;
  cookingTime: number;
  difficulty?: string;
  ingredients: {
    unit: { label: string; slug: string };
    ingredient: { name: string };
  }[];
  photos: { url: string }[];
  steps: { position: number; text: string }[];
}
