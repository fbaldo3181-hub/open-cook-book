import { createI18n, type PluralizationRule } from 'vue-i18n'
import ca from './locales/ca.json'
import da from './locales/da.json'
import de from './locales/de.json'
import en from './locales/en.json'
import es from './locales/es.json'
import fi from './locales/fi.json'
import fr from './locales/fr.json'
import hr from './locales/hr.json'
import it from './locales/it.json'
import nl from './locales/nl.json'
import pl from './locales/pl.json'
import pt from './locales/pt.json'
import ro from './locales/ro.json'
import ru from './locales/ru.json'
import sv from './locales/sv.json'
import uk from './locales/uk.json'

const messages = { ca, da, de, en, es, fi, fr, hr, it, nl, pl, pt, ro, ru, sv, uk }
export type Locale = keyof typeof messages

export const LOCALES: Record<Locale, string> = {
  ca: 'Català', da: 'Dansk', de: 'Deutsch', en: 'English', es: 'Español', fi: 'Suomi',
  fr: 'Français', hr: 'Hrvatski', it: 'Italiano', nl: 'Nederlands', pl: 'Polski',
  pt: 'Português', ro: 'Română', ru: 'Русский', sv: 'Svenska', uk: 'Українська',
}

/** Langues à trois formes plurielles, dans l'ordre des messages */
const plural = (locale: string, forms: Intl.LDMLPluralRule[]): PluralizationRule => {
  const rules = new Intl.PluralRules(locale)
  return (count) => {
    const index = forms.indexOf(rules.select(count))
    return index < 0 ? forms.length - 1 : index
  }
}

/** Les autres langues : singulier | pluriel */
const twoForms = (locale: string) => plural(locale, ['one', 'other'])

const isLocale = (value: string): value is Locale => Object.hasOwn(messages, value)

function initialLocale(): Locale {
  let saved: string | null = null
  try {
    saved = localStorage.getItem('locale')
  } catch {
    // stockage indisponible
  }
  const candidates = [saved, ...navigator.languages.map((l) => l.split('-')[0])]
  return candidates.find((l): l is Locale => !!l && isLocale(l)) ?? 'en'
}

export const i18n = createI18n({
  legacy: false,
  locale: initialLocale(),
  fallbackLocale: 'en',
  messages,
  pluralRules: {
    ...Object.fromEntries(Object.keys(messages).map((l) => [l, twoForms(l)])),
    hr: plural('hr', ['one', 'few', 'other']),
    ro: plural('ro', ['one', 'few', 'other']),
    pl: plural('pl', ['one', 'few', 'many']),
    ru: plural('ru', ['one', 'few', 'many']),
    uk: plural('uk', ['one', 'few', 'many']),
  },
})

document.documentElement.lang = i18n.global.locale.value

export function setLocale(locale: Locale) {
  i18n.global.locale.value = locale
  document.documentElement.lang = locale
  try {
    localStorage.setItem('locale', locale)
  } catch {
    // le choix ne sera pas mémorisé
  }
}

export const LocalesMap: Record<Locale, string> = LOCALES

export function getLocale() {
  const LocalesMap = {
    ca: 'cat', da: 'dan', de: 'deu', en: 'eng', es: 'spa', fi: 'fin',
    fr: 'fra', hr: 'hrv', it: 'ita', nl: 'nld', pl: 'pol',
    pt: 'por', ro: 'ron', ru: 'rus', sv: 'swe', uk: 'ukr',
  }
  return LocalesMap[i18n.global.locale.value] || 'eng'
}