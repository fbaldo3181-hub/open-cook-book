import { Difficulty } from '../constants.js';
import type { PageLike } from '../interfaces.js';

export interface Ingredient {
  quantity: number | null;
  unit: string | null;
  name: string;
  raw: string;
}

export interface Recipe {
  title: string | null;
  preparationTime: number | null;
  cookingTime: number | null;
  ingredients: Ingredient[];
  difficulty?: Difficulty;
  steps: { order: number; section: string; text: string }[];
}

// Puce ("- ", "• ") ou numéro ("1. ", "2) ")
const MARKER = /^\s*(?:[-–—•*·]|\d{1,2}[.)])\s+/;

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

function toMinutes(value: string): number | null {
  const s = plain(value).replace(/rnn/g, 'mn'); // erreur OCR fréquente
  const hours = s.match(/(\d+)\s*(?:h|heures?)(?![a-z])\s*(\d+)?/);
  if (hours) return Number(hours[1]) * 60 + Number(hours[2] ?? 0);
  const minutes = s.match(/(\d+)\s*(?:mn|min|minutes?)(?![a-z])/);
  return minutes ? Number(minutes[1]) : null;
}

const UNIT =
  /^(c(?:uill[eè]res?|uill?)?\.?\s*[àa]\.?\s*(?:s(?:oupe|\.)?|c(?:af[ée]|\.)?)|pinc[ée]es?|sachets?|gousses?|tranches?|verres?|zestes?|tasses?|pots?|un peu|kg|mg|g|cl|ml|l)(?=\s|$)/i;

function parseIngredient(raw: string): Ingredient {
  let rest = raw;
  let quantity: number | null = null;
  let unit: string | null = null;

  const q = rest.match(/^(\d+\/\d+|\d+(?:[.,]\d+)?)\s*/);
  if (q) {
    const [a, b] = q[1].replace(',', '.').split('/').map(Number);
    quantity = b ? a / b : a;
    rest = rest.slice(q[0].length);
    const u = rest.match(UNIT);
    if (u) {
      unit = u[1];
      rest = rest.slice(u[0].length).trim();
    }
  }
  return {
    quantity,
    unit,
    name: rest.replace(/^(?:de\s+|d['’]\s*)/i, ''),
    raw,
  };
}

export function parseRecipe(page: PageLike): Recipe {
  const recipe: Recipe = {
    title: null,
    preparationTime: null,
    cookingTime: null,
    ingredients: [],
    steps: [],
  };

  let section: string | null = null;
  let items: {
    text: string;
    left: number;
    marked: boolean;
    section: string;
  }[] = [];
  const ingredients: typeof items = [];
  const steps: typeof items = [];

  const lines = [...page.lines].sort((a, b) => a.bbox.top - b.bbox.top);

  for (const line of lines) {
    const text = line.words
      .map((w) => w.text)
      .join(' ')
      .trim();
    if (!text) continue;
    const key = plain(text);

    // "Préparation : 1mn" / "Cuisson 5mn" : une durée
    const time = key.match(/^(preparation|cuisson)\s*:?\s*(\d.*)$/);
    if (time) {
      const minutes = toMinutes(time[2]);
      if (time[1] === 'preparation') recipe.preparationTime = minutes;
      else recipe.cookingTime = minutes;
      continue;
    }

    // "Ingrédients :", "Préparation :" : un titre de section
    const header = key.match(
      /^(ingredients|preparation|cuisson|etapes|instructions|realisation)(?:\s*\([^)]*\)|\s+pour\s+.*?)?\s*:?$/,
    );
    if (header) {
      section = header[1];
      items = section === 'ingredients' ? ingredients : steps;
      continue;
    }

    if (!section) {
      recipe.title ??= text;
      continue;
    }

    const marked = MARKER.test(text);
    const previous = items[items.length - 1];
    const indented =
      previous?.marked &&
      line.bbox.left > previous.left + (line.bbox.bottom - line.bbox.top) / 2;
    // Suite d'un élément coupé sur deux lignes
    if (
      !marked &&
      previous?.section === section &&
      (indented || /^\p{Ll}/u.test(text))
    ) {
      previous.text += ` ${text}`;
      continue;
    }

    items.push({
      text: text.replace(MARKER, ''),
      left: line.bbox.left,
      marked,
      section,
    });
  }

  recipe.ingredients = ingredients.map((i) => parseIngredient(i.text));
  recipe.steps = steps.map((s, i) => ({
    order: i + 1,
    section: s.section,
    text: s.text,
  }));
  return recipe;
}
