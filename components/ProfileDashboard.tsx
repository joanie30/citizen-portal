// components/ProfileDashboard.tsx
'use client';

import { useState, type ReactNode } from 'react';
import { CitizenProfile } from '@/types';
import StatusBadge, { toneFor } from './StatusBadge';
import { useT } from './I18nProvider';

const fmt = (n: number, loc: string) => n.toLocaleString(loc, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const yearsSince = (d: string) => Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 31_557_600_000));

function Card({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl ${className}`}>
      <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-white/5 py-2 last:border-0">
      <span className="text-sm text-slate-400">{label}</span>
      <span className="text-right text-sm font-medium text-slate-100">{children}</span>
    </div>
  );
}

function Masked({ value }: { value: string }) {
  const { t } = useT();
  const [shown, setShown] = useState(false);
  return (
    <span>
      {shown ? value : '••••••••••'}
      <button type="button" onClick={() => setShown(!shown)} className="ml-2 text-xs font-semibold text-cyan-300 hover:underline">
        {shown ? t('hide') : t('reveal')}
      </button>
    </span>
  );
}

const Empty = ({ text }: { text: string }) => <p className="text-sm text-slate-500">{text}</p>;

export default function ProfileDashboard({ profile }: { profile: CitizenProfile }) {
  const { t, locale } = useT();
  const usd = (n: number) => fmt(n, locale);
  const tax = profile.tax ?? { totalAssessed: 0, totalPaid: 0, dueDate: '' };
  const remaining = Math.max(0, tax.totalAssessed - tax.totalPaid);
  const pct = tax.totalAssessed > 0 ? Math.min(100, Math.round((tax.totalPaid / tax.totalAssessed) * 100)) : 100;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = tax.dueDate ? Math.round((new Date(`${tax.dueDate}T00:00:00`).getTime() - today.getTime()) / 864e5) : 0;
  const taxState = remaining === 0 ? 'paid' : tax.dueDate && days < 0 ? 'over' : tax.dueDate && days <= 30 ? 'soon' : 'open';
  const TONE = {
    paid: { box: 'border-emerald-400/30 bg-emerald-400/10', bar: 'bg-emerald-400', txt: 'text-emerald-300' },
    over: { box: 'border-rose-400/40 bg-rose-400/10', bar: 'bg-rose-400', txt: 'text-rose-300' },
    soon: { box: 'border-amber-400/40 bg-amber-400/10', bar: 'bg-amber-400', txt: 'text-amber-300' },
    open: { box: 'border-cyan-400/30 bg-cyan-400/10', bar: 'bg-cyan-400', txt: 'text-cyan-300' },
  }[taxState];
  const { personal, origin, family, financial, property, assets, legal } = profile;
  const initials = personal.fullName.split(' ').filter((w) => /^[A-Za-z]/.test(w)).map((w) => w[0]).slice(0, 2).join('');
  const net = financial.totalLiquidBalance + property.estimatedTotalPropertyValue - financial.activeLiabilities;

  const alerts: string[] = [];
  if (personal.idStatus !== 'Active') alerts.push(t('aId', { s: t(personal.idStatus).toLowerCase(), d: personal.idExpirationDate }));
  const badV = assets.vehicles.filter((v) => v.registrationStatus !== 'Valid').length;
  if (badV) alerts.push(t('aVeh', { n: badV }));
  if (legal.convictions.some((c) => c.status === 'Active')) alerts.push(t('aConv'));

  return (
    <div className="mt-10 space-y-5">
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-violet-500/20 via-white/5 to-cyan-400/20 p-6 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl bg-white/10 text-2xl font-semibold text-white ring-1 ring-white/20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {profile.photo ? <img src={profile.photo} alt={personal.fullName} className="h-full w-full object-cover" /> : initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-2xl font-semibold tracking-tight text-white">{personal.fullName}</p>
            <p className="font-mono text-sm text-slate-400">{profile.profileId}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <StatusBadge label={t('idBadge', { s: t(personal.idStatus) })} tone={toneFor(personal.idStatus)} />
              <StatusBadge label={legal.visaStatus} />
              <StatusBadge label={t(origin.bornInUSA ? 'bornUSA' : 'moved')} tone="gray" />
            </div>
          </div>
        </div>
      </div>

      {alerts.length > 0 && (
        <div role="alert" className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
          <p className="mb-1 font-semibold">{t('attention')}</p>
          <ul className="list-inside list-disc">{alerts.map((a) => <li key={a}>{a}</li>)}</ul>
        </div>
      )}

      <section className={`rounded-3xl border p-6 backdrop-blur-xl ${TONE.box}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">{t('cTax')}</h2>
          <span className={`text-sm font-semibold ${TONE.txt}`}>
            {taxState === 'paid' ? t('tPaidFull') : taxState === 'over' ? t('tOver', { n: -days }) : tax.dueDate ? t('tSoon', { n: days }) : ''}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
          {([[t('tAssessed'), usd(tax.totalAssessed)], [t('tPaid'), usd(tax.totalPaid)], [t('tRemain'), usd(remaining)], [t('tDeadline'), tax.dueDate || '—']] as const).map(([l, v]) => (
            <div key={l}>
              <p className="text-[11px] uppercase tracking-widest text-slate-400">{l}</p>
              <p className="mt-1 text-xl font-semibold text-white">{v}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full ${TONE.bar}`} style={{ width: `${pct}%` }} /></div>
        <p className="mt-1 text-xs text-slate-400">{pct}%</p>
        {taxState === 'paid' ? (
          <p className="mt-4 text-sm text-emerald-200">{t('tClear')}</p>
        ) : (
          <div role="alert" className="mt-5 rounded-2xl border border-white/10 bg-black/30 p-4 text-sm">
            <p className={`font-semibold ${TONE.txt}`}>{t('tWarnTitle')}</p>
            <p className="mt-1 leading-relaxed text-slate-200">
              {t(taxState === 'over' ? 'tWarnOver' : 'tWarnDue', { a: usd(remaining), d: tax.dueDate || '—', n: -days })}
            </p>
          </div>
        )}
      </section>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {([[t('sLiquid'), usd(financial.totalLiquidBalance)], [t('sProperty'), usd(property.estimatedTotalPropertyValue)], [t('sLiab'), usd(financial.activeLiabilities)], [t('sNet'), usd(net)]] as const).map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl">
            <p className="text-[11px] uppercase tracking-widest text-slate-500">{l}</p>
            <p className="mt-1 bg-gradient-to-r from-white to-slate-400 bg-clip-text text-xl font-semibold text-transparent">{v}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card title={t('cIdentity')}>
          <Row label={t('dob')}><Masked value={personal.dateOfBirth} /></Row>
          <Row label={t('address')}><Masked value={personal.currentAddress} /></Row>
          <Row label={t('marital')}>{t(personal.maritalStatus)}{personal.spouseName ? ` · ${personal.spouseName}` : ''}</Row>
          <Row label={t('idExp')}>{personal.idExpirationDate}</Row>
        </Card>

        <Card title={t('cOrigin')}>
          <Row label={t('placeBirth')}>{origin.placeOfBirth}</Row>
          <Row label={t('status')}>{t(origin.bornInUSA ? 'bornUSA' : 'moved')}</Row>
          {!origin.bornInUSA && origin.arrivalDate && (
            <>
              <Row label={t('arrived')}>{origin.arrivalDate} · {t('yrs', { n: yearsSince(origin.arrivalDate) })}</Row>
              {origin.arrivalReason && <Row label={t('reason')}>{t(origin.arrivalReason)}</Row>}
            </>
          )}
        </Card>

        <Card title={`${t('children')} (${family.children.length})`}>
          {family.children.length === 0 && <Empty text={t('noChildren')} />}
          {family.children.map((c) => (
            <Row key={`${c.name}-${c.dateOfBirth}`} label={c.name}>{t('age', { n: yearsSince(c.dateOfBirth) })} · {t('bornAbbr')} {c.dateOfBirth}</Row>
          ))}
        </Card>

        <Card title={t('cFinance')}>
          <Row label={t('credit')}>{financial.creditScore}</Row>
          <Row label={t('realEstate')}>{property.realEstateCount}</Row>
          <Row label={t('residence')}>{property.primaryResidence}</Row>
        </Card>

        <Card title={`${t('vehicles')} (${assets.vehicles.length})`}>
          {assets.vehicles.length === 0 && <Empty text={t('noneReg')} />}
          {assets.vehicles.map((v) => (
            <Row key={v.plateNumber} label={v.plateNumber}>{v.year} {v.make} {v.model} <StatusBadge label={v.registrationStatus} /></Row>
          ))}
        </Card>

        <Card title={`${t('firearms')} (${assets.firearms.length})`}>
          {assets.firearms.length === 0 && <Empty text={t('noneReg')} />}
          {assets.firearms.map((f) => (
            <Row key={f.registrationId} label={f.registrationId}>{f.make} {t(f.type)} ({f.caliber})</Row>
          ))}
        </Card>

        <Card title={`${t('legal')} (${legal.convictions.length})`} className="md:col-span-2">
          {legal.convictions.length === 0 && <Empty text={t('noRecords')} />}
          {legal.convictions.map((c) => (
            <Row key={`${c.offense}-${c.date}`} label={c.date}>{c.offense} <StatusBadge label={c.severity} /> <StatusBadge label={c.status} /></Row>
          ))}
        </Card>
      </div>
    </div>
  );
}
