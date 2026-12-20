export type LocaleId = 'pt' | 'en' | 'es' | 'it' | 'de' | 'fr' | 'ru';

export interface LocaleOption {
  id: LocaleId;
  shortLabel: string;
  label: string;
  htmlLang: string;
  numberLocale: string;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  { id: 'pt', shortLabel: 'PT', label: 'Português (BR)', htmlLang: 'pt-BR', numberLocale: 'pt-BR' },
  { id: 'en', shortLabel: 'EN', label: 'English', htmlLang: 'en', numberLocale: 'en-US' },
  { id: 'es', shortLabel: 'ES', label: 'Español', htmlLang: 'es', numberLocale: 'es-ES' },
  { id: 'it', shortLabel: 'IT', label: 'Italiano', htmlLang: 'it', numberLocale: 'it-IT' },
  { id: 'de', shortLabel: 'DE', label: 'Deutsch', htmlLang: 'de', numberLocale: 'de-DE' },
  { id: 'fr', shortLabel: 'FR', label: 'Français', htmlLang: 'fr', numberLocale: 'fr-FR' },
  { id: 'ru', shortLabel: 'RU', label: 'Русский', htmlLang: 'ru', numberLocale: 'ru-RU' },
];

export function getLocaleOption(id: LocaleId): LocaleOption {
  return LOCALE_OPTIONS.find((l) => l.id === id) ?? LOCALE_OPTIONS[0];
}
