import { LANGUAGES, type Language, type LanguagePack } from './languages.js';

export interface PageLike {
  lines: {
    bbox: { left: number; top: number; bottom: number };
    words: { text: string }[];
  }[];
}

export enum Difficulty {
  EASY = 'Facile',
  MEDIUM = 'Moyen',
  HARD = 'Difficile',
}

export type StepSection = 'preparation' | 'cooking' | 'steps';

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
  steps: { order: number; section: StepSection; text: string }[];
}

// Puce ("- ", "• ") ou numéro ("1. ", "2) ")
const MARKER = /^\s*(?:[-–—•*·]|\d{1,2}[.)])\s+/;

// Minuscules sans accents. Caractère par caractère : sur un texte NFC,
// les positions restent les mêmes que dans l'original.
const fold = (s: string) =>
  Array.from(s.normalize('NFC'), (c) =>
    c.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(),
  ).join('');

/** Alternative regex, termes les plus longs d'abord ; points et espaces facultatifs */
const oneOf = (terms: string[]) =>
  [...terms]
    .sort((a, b) => b.length - a.length)
    .map((term) =>
      fold(term)
        .replace(/[*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\./g, '\0')
        .replace(/ /g, '\\s*')
        .replace(/\0/g, '\\.?'),
    )
    .join('|');

function compile(lang: LanguagePack) {
  const { sections, times } = lang;
  const titles = Object.values(sections).flat();
  return {
    sections,
    partitives: lang.partitives,
    header: new RegExp(
      `^(${oneOf(titles)})(?:\\s*\\([^)]*\\)|\\s+(?:${oneOf(lang.servingsFor)})\\s+.*?)?\\s*:?$`,
      'u',
    ),
    preparationTime: new RegExp(
      `^(?:${oneOf(times.preparation)})\\s*:?\\s*(\\d.*)$`,
      'u',
    ),
    cookingTime: new RegExp(
      `^(?:${oneOf(times.cooking)})\\s*:?\\s*(\\d.*)$`,
      'u',
    ),
    hours: new RegExp(
      `(\\d+)\\s*(?:${oneOf(lang.hours)})(?!\\p{L})\\.?\\s*(\\d+)?`,
      'u',
    ),
    minutes: new RegExp(`(\\d+)\\s*(?:${oneOf(lang.minutes)})(?!\\p{L})`, 'u'),
    unit: new RegExp(`^(?:${oneOf(lang.units)})(?![\\p{L}\\p{N}])`, 'u'),
  };
}

type Rules = ReturnType<typeof compile>;

function toMinutes(value: string, rules: Rules): number | null {
  const s = value.replace(/rnn/g, 'mn'); // erreur OCR fréquente
  const hours = s.match(rules.hours);
  if (hours) return Number(hours[1]) * 60 + Number(hours[2] ?? 0);
  const minutes = s.match(rules.minutes);
  return minutes ? Number(minutes[1]) : null;
}

function parseIngredient(raw: string, rules: Rules): Ingredient {
  let rest = raw.normalize('NFC');
  let quantity: number | null = null;
  let unit: string | null = null;

  const q = rest.match(/^(\d+\/\d+|\d+(?:[.,]\d+)?)\s*/);
  if (q) {
    const [a, b] = q[1]!.replace(',', '.').split('/').map(Number);
    quantity = (b ? a! / b : a) || 1;
    rest = rest.slice(q[0].length);
    const u = fold(rest).match(rules.unit);
    if (u) {
      unit = rest.slice(0, u[0].length).trim();
      rest = rest.slice(u[0].length).trim();
    }
  }
  const partitive = rules.partitives.find((p) =>
    fold(rest).startsWith(fold(p)),
  );
  return {
    quantity,
    unit,
    name: rest.slice(partitive?.length ?? 0).trim(),
    raw,
  };
}

export function parseRecipe(
  page: PageLike,
  language: Language = 'fra',
): Recipe {
  const rules = compile(LANGUAGES[language]);
  const recipe: Recipe = {
    title: null,
    preparationTime: null,
    cookingTime: null,
    ingredients: [],
    steps: [],
  };

  let section: 'ingredients' | StepSection | null = null;
  let items: {
    text: string;
    left: number;
    marked: boolean;
    section: 'ingredients' | StepSection;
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
    const key = fold(text);

    // "Préparation : 1mn" / "Cuisson 5mn" : une durée
    const prep = key.match(rules.preparationTime);
    if (prep) {
      recipe.preparationTime = toMinutes(prep[1]!, rules);
      continue;
    }
    const cook = key.match(rules.cookingTime);
    if (cook) {
      recipe.cookingTime = toMinutes(cook[1]!, rules);
      continue;
    }

    // "Ingrédients :", "Préparation :" : un titre de section
    const header = key.match(rules.header);
    if (header) {
      const title = header[1]!.replace(/\s/g, '');
      section = (
        Object.keys(rules.sections) as (keyof Rules['sections'])[]
      ).find((name) =>
        rules.sections[name].some((t) => fold(t).replace(/\s/g, '') === title),
      )!;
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

  recipe.ingredients = ingredients.map((i) => parseIngredient(i.text, rules));
  recipe.steps = steps.map((s, i) => ({
    order: i + 1,
    section: s.section as StepSection,
    text: s.text,
  }));
  return recipe;
}
