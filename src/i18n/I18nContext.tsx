import React, { createContext, useContext, useEffect, useState } from 'react';
import enDict from './en.json';
import amDict from './am.json';
import { Language } from '../types/models';
import { storageAdapter } from '../services/storageAdapter';

type Dict = typeof enDict;

interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (path: string, vars?: Record<string, string | number>) => string;
  pickText: (enText: string, amText?: string) => string;
  formatETB: (amount: number) => string;
}

const dictionaries: Record<Language, Dict> = {
  en: enDict,
  am: amDict as Dict,
};

function resolvePath(obj: unknown, path: string): string | undefined {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => storageAdapter.readLanguage());

  const setLang = (next: Language) => {
    setLangState(next);
    storageAdapter.writeLanguage(next);
  };

  useEffect(() => {
    document.documentElement.lang = lang === 'am' ? 'am' : 'en';
  }, [lang]);

  const t = (path: string, vars?: Record<string, string | number>): string => {
    const primary = resolvePath(dictionaries[lang], path);
    const fallback = resolvePath(dictionaries.en, path);
    let template = primary ?? fallback ?? path;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        template = template.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
      }
    }
    return template;
  };

  const pickText = (enText: string, amText?: string): string => {
    if (lang === 'am' && amText && amText.trim().length > 0) {
      return amText;
    }
    return enText;
  };

  const formatETB = (amount: number): string => {
    const formatted = Number.isInteger(amount)
      ? amount.toLocaleString('en-US')
      : amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `${formatted} ${t('common.etb')}`;
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, t, pickText, formatETB }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
