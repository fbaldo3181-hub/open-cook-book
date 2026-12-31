/** Sous-ensemble d'une page Scribe (OcrPage) utilisé par le parseur */
export interface PageLike {
  lines: {
    bbox: { left: number; top: number; bottom: number };
    words: { text: string }[];
  }[];
}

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
