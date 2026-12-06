import { useCallback, useEffect, useMemo, useState } from 'react';
import { I18nContext, detectLanguage, storeLanguage, translate } from './i18n';
import { setCoreLang } from '../grownups/core';

export default function I18nProvider({ children }) {
  const [lang, setLangState] = useState(detectLanguage);

  useEffect(() => {
    setCoreLang(lang); // Learning / Parent mode / promo strings follow DreamPick's language
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next) => {
    storeLanguage(next);
    setLangState(next);
  }, []);

  const value = useMemo(() => ({
    lang,
    setLang,
    t: (key, vars) => translate(lang, key, vars),
  }), [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
