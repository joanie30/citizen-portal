// components/I18nProvider.tsx
'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Lang, LOCALES, dict, isLang } from '@/lib/i18n';

const KEY = 'ncsp-lang';      // user's manual choice (wins over detection)
const SKEY = 'ncsp-lang-auto'; // detected language, cached for the session

type Ctx = { lang: Lang; setLang: (l: Lang) => void; locale: string; t: (k: string, v?: Record<string, string | number>) => string };
const I18nCtx = createContext<Ctx>(null as unknown as Ctx);
export const useT = () => useContext(I18nCtx);

export default function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>('en');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const forced = /[?&]country=/.test(location.search);
      const saved = localStorage.getItem(KEY);
      const cached = sessionStorage.getItem(SKEY);
      let l: Lang | undefined;
      if (!forced && isLang(saved)) l = saved;
      else if (!forced && isLang(cached)) l = cached;
      else {
        try {
          const d = await (await fetch('/api/locale' + location.search, { signal: AbortSignal.timeout(4000) })).json();
          if (isLang(d.lang)) { l = d.lang; sessionStorage.setItem(SKEY, d.lang); }
        } catch { /* fall back to English */ }
      }
      setL(l ?? 'en');
      setReady(true);
    })();
  }, []);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = useCallback((l: Lang) => { setL(l); localStorage.setItem(KEY, l); }, []);
  const t = useCallback((k: string, v?: Record<string, string | number>) => {
    let s = dict[lang][k] ?? dict.en[k] ?? k;
    if (v) for (const [a, b] of Object.entries(v)) s = s.replaceAll(`{${a}}`, String(b));
    return s;
  }, [lang]);
  const value = useMemo(() => ({ lang, setLang, t, locale: LOCALES[lang] }), [lang, setLang, t]);

  if (!ready) return null;
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}
