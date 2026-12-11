// components/PhotoUpload.tsx
'use client';

import { useState } from 'react';
import { useT } from './I18nProvider';

export default function PhotoUpload({ value, onChange }: { value?: string; onChange: (dataUrl?: string) => void }) {
  const { t } = useT();
  const [err, setErr] = useState('');

  const handle = (file?: File) => {
    setErr('');
    if (!file) return;
    if (!file.type.startsWith('image/')) return setErr(t('pType'));
    if (file.size > 5_000_000) return setErr(t('pSize'));
    const img = new Image();
    img.onload = () => {
      const size = 256, s = Math.min(img.width, img.height);
      const c = document.createElement('canvas');
      c.width = c.height = size;
      c.getContext('2d')!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      onChange(c.toDataURL('image/jpeg', 0.82));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => setErr(t('pRead'));
    img.src = URL.createObjectURL(file);
  };

  return (
    <div className="flex items-center gap-4">
      <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white/5 text-xs text-slate-500">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value ? <img src={value} alt="Profile preview" className="h-full w-full object-cover" /> : t('pNone')}
      </div>
      <div>
        <label className="cursor-pointer rounded-xl bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/20">
          {t('pUpload')}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => handle(e.target.files?.[0])} />
        </label>
        {value && <button type="button" onClick={() => onChange(undefined)} className="ml-3 text-sm text-rose-300 hover:underline">{t('pRemove')}</button>}
        {err && <p className="mt-2 text-xs text-rose-300">{err}</p>}
      </div>
    </div>
  );
}
