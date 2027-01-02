import type { RecipeDraft } from '@/services/api.service'
import { parseRecipe } from '@/ocr/recipe.parser'
import type { Language } from '@/ocr/languages'

// Langue de l'interface -> code scribe.js
const CODES: Record<string, Language> = {
  ca: 'cat', da: 'dan', de: 'deu', en: 'eng', es: 'spa', fi: 'fin', fr: 'fra', hr: 'hrv',
  it: 'ita', nl: 'nld', pl: 'pol', pt: 'por', ro: 'ron', ru: 'rus', sv: 'swe', uk: 'ukr',
}

export async function readRecipe(image: File, locale: string): Promise<RecipeDraft> {
  const language = CODES[locale] ?? 'eng'
  // @ts-expect-error scribe.js-ocr has no types
  const scribe = (await import('scribe.js-ocr')).default
  scribe.opt.workerN = 1

  let doc;
  try {
    doc = await scribe.openDocument([image])
    await doc.recognize({ langs: [language], mode: 'speed' })
    const recipe = parseRecipe(doc.getPage(0), language)
    return {
      title: recipe.title ?? '',
      preparationTime: recipe.preparationTime,
      cookingTime: recipe.cookingTime,
      ingredients: recipe.ingredients.map(({ name, quantity, unit }) => ({
        name,
        quantity,
        unit: unit ?? '',
      })),
      steps: recipe.steps.map((step, position) => ({ position, text: step.text })),
    }
  } finally {
    await doc?.close()
    await scribe.terminate()
  }
}