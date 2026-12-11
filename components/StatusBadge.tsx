// components/StatusBadge.tsx
'use client';

import { useT } from './I18nProvider';
export type Tone = 'green' | 'red' | 'amber' | 'gray' | 'blue';

const TONES: Record<Tone, string> = {
  green: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/30',
  red: 'bg-rose-400/10 text-rose-300 ring-rose-400/30',
  amber: 'bg-amber-400/10 text-amber-300 ring-amber-400/30',
  gray: 'bg-slate-400/10 text-slate-300 ring-slate-400/30',
  blue: 'bg-cyan-400/10 text-cyan-300 ring-cyan-400/30',
};

export function toneFor(s: string): Tone {
  if (['Active', 'Valid', 'Citizen', 'Served', 'Approved'].includes(s)) return 'green';
  if (['Expired', 'Suspended', 'Felony', 'Denied', 'Revoked'].includes(s)) return 'red';
  if (['Pending Renewal', 'Misdemeanor', 'Processing'].includes(s)) return 'amber';
  if (['Permanent Resident', 'Visa Holder'].includes(s)) return 'blue';
  return 'gray';
}

export default function StatusBadge({ label, tone }: { label: string; tone?: Tone }) {
  const { t } = useT();
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[tone ?? toneFor(label)]}`}>
      {t(label)}
    </span>
  );
}
