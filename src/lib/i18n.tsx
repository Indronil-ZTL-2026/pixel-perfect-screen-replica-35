import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { num as formatNum, type Lang } from "./format";

type I18n = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** Picks the English or Bangla text. */
  t: (en: string, bn: string) => string;
  n: (value: string | number) => string;
};

const I18nContext = createContext<I18n>({
  lang: "en",
  setLang: () => {},
  t: (en) => en,
  n: (value) => String(value),
});

const KEY = "niramoy-lang";

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem(KEY);
    if (saved === "bn" || saved === "en") setLangState(saved);
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    window.localStorage.setItem(KEY, next);
  }, []);

  const value = useMemo<I18n>(
    () => ({
      lang,
      setLang,
      t: (en, bn) => (lang === "bn" ? bn : en),
      n: (v) => formatNum(v, lang),
    }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  return useContext(I18nContext);
}
