// components/ListEditor.tsx
'use client';

import { useT } from './I18nProvider';

export const inputCls = 'w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none [color-scheme:dark]';

export type Field<T> = { key: keyof T & string; label: string; type?: 'text' | 'number' | 'date'; options?: string[] };

export default function ListEditor<T extends object>({ title, items, onChange, blank, fields }: {
  title: string; items: T[]; onChange: (next: T[]) => void; blank: T; fields: Field<T>[];
}) {
  const { t } = useT();
  const update = (i: number, key: string, value: string | number) =>
    onChange(items.map((x, j) => (j === i ? { ...x, [key]: value } : x)));

  return (
    <fieldset className="space-y-3 rounded-2xl border border-white/10 p-4">
      <legend className="px-2 text-xs font-medium uppercase tracking-wider text-slate-400">{title} ({items.length})</legend>
      {items.map((item, i) => (
        <div key={i} className="grid grid-cols-2 gap-2 rounded-xl bg-white/[0.03] p-3 sm:grid-cols-4">
          {fields.map((f) => {
            const val = (item as Record<string, unknown>)[f.key];
            return (
              <label key={f.key} className="block text-[11px] uppercase tracking-wider text-slate-500">
                {f.label}
                {f.options ? (
                  <select value={String(val ?? '')} onChange={(e) => update(i, f.key, e.target.value)} className={`${inputCls} mt-1 normal-case`}>
                    {f.options.map((o) => <option key={o} value={o}>{t(o)}</option>)}
                  </select>
                ) : (
                  <input
                    type={f.type ?? 'text'} value={String(val ?? '')} className={`${inputCls} mt-1 normal-case`}
                    onChange={(e) => update(i, f.key, f.type === 'number' ? Number(e.target.value) : e.target.value)}
                  />
                )}
              </label>
            );
          })}
          <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="col-span-2 self-end text-left text-xs text-rose-300 hover:underline sm:col-span-4">{t('remove')}</button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, { ...blank }])} className="text-sm text-cyan-300 hover:underline">{t('add')}</button>
    </fieldset>
  );
}
