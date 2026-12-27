import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import i18n, { applyDocumentDirection, LANGUAGE_STORAGE_KEY } from '@/i18n';
import type { LanguageCode } from '@/types/models';

interface LocaleContextValue {
  language: LanguageCode;
  isRTL: boolean;
  setLanguage: (lang: LanguageCode) => void;
  toggleLanguage: () => void;
}

const LocaleContext = createContext<LocaleContextValue | undefined>(undefined);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(
    i18n.language === 'en' ? 'en' : 'ar'
  );

  useEffect(() => {
    applyDocumentDirection(language);
  }, [language]);

  const setLanguage = useCallback((lang: LanguageCode) => {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore
    }
    void i18n.changeLanguage(lang);
    applyDocumentDirection(lang);
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'ar' ? 'en' : 'ar');
  }, [language, setLanguage]);

  return (
    <LocaleContext.Provider
      value={{
        language,
        isRTL: language === 'ar',
        setLanguage,
        toggleLanguage,
      }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider');
  return ctx;
}
