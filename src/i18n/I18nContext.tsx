import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LocaleId, getLocaleOption } from './types';
import { pt, TranslationDict } from './translations/pt';
import { en } from './translations/en';
import { es } from './translations/es';
import { it } from './translations/it';
import { de } from './translations/de';
import { fr } from './translations/fr';
import { ru } from './translations/ru';

const STORAGE_KEY = 'notepadlx_locale_v1';

const DICTS: Record<LocaleId, TranslationDict> = { pt, en, es, it, de, fr, ru };

function loadInitialLocale(): LocaleId {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as LocaleId | null;
    if (saved && saved in DICTS) return saved;
  } catch {
    // Ignore storage errors
  }
  return 'pt';
}

export function formatMessage(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in params ? String(params[key]) : `{${key}}`
  );
}

interface I18nContextValue {
  locale: LocaleId;
  setLocale: (next: LocaleId) => void;
  htmlLang: string;
  numberLocale: string;
  t: TranslationDict;
  fmt: (template: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<LocaleId>(() => loadInitialLocale());

  const option = useMemo(() => getLocaleOption(locale), [locale]);

  useEffect(() => {
    document.documentElement.lang = option.htmlLang;
  }, [option.htmlLang]);

  const setLocale = useCallback((next: LocaleId) => {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const fmt = useCallback(
    (template: string, params?: Record<string, string | number>) => formatMessage(template, params),
    []
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      htmlLang: option.htmlLang,
      numberLocale: option.numberLocale,
      t: DICTS[locale],
      fmt,
    }),
    [locale, setLocale, option.htmlLang, option.numberLocale, fmt]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}
