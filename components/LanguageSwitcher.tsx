// components/LanguageSwitcher.tsx
'use client';

import { LANGS, Lang } from '@/lib/i18n';
import { useT } from './I18nProvider';

export default function LanguageSwitcher() {
  const { lang, setLang } = useT();
  return (
    <select
      aria-label="Language"
      value={lang}
      onChange={(e) => setLang(e.target.value as Lang)}
      className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-slate-200 outline-none transition hover:bg-white/10 [color-scheme:dark]"
    >
      {(Object.keys(LANGS) as Lang[]).map((l) => <option key={l} value={l}>{LANGS[l]}</option>)}
    </select>
  );
}
