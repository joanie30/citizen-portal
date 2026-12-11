// components/ProfileDashboard.tsx - overview first; the person picks what to open
'use client';

import { useState, type ReactNode } from 'react';
import { CitizenProfile } from '@/types';
import { FIELDS, FIELD_KEYS, FieldKey } from '@/lib/changes';
import StatusBadge, { toneFor } from './StatusBadge';
import { useT } from './I18nProvider';

const fmt = (n: number, loc: string) => n.toLocaleString(loc, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const yearsSince = (d: string) => Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 31_557_600_000));
const input = 'w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none [color-scheme:dark]';
const LABELS: Record<FieldKey, string> = {
  fullName: 'Full name', dateOfBirth: 'Date of birth', currentAddress: 'Address', maritalStatus: 'Marital status', spouseName: 'Spouse name',
  placeOfBirth: 'Place of birth', position: 'Position', companyName: 'Company', phone: 'Phone', email: 'Email',
};
const ADVICE: Record<string, string> = {
  Processing: 'Your application is being processed. Keep your documents ready and reply quickly if more information is requested.',
  Approved: 'Your visa is valid until {d}. Apply for renewal well before it expires.',
  Denied: 'Your application was not approved. You may be able to reapply or appeal. Contact the immigration office for guidance.',
  Expired: 'Your visa has expired. You may need to go back to your home country and apply again, or contact the immigration office about renewal.',
  Revoked: 'Your visa was cancelled. Contact the immigration office. You may be required to leave the country and reapply from your home country.',
};
const VISA_BOX: Record<string, string> = {
  Processing: 'border-amber-400/40 bg-amber-400/10', Approved: 'border-emerald-400/30 bg-emerald-400/10',
  Denied: 'border-rose-400/40 bg-rose-400/10', Expired: 'border-rose-400/40 bg-rose-400/10', Revoked: 'border-rose-400/40 bg-rose-400/10',
};

function Card({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl ${className}`}>
      {title && <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{title}</h2>}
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

function Masked({ value, hidden = '••••••••••' }: { value: string; hidden?: string }) {
  const { t } = useT();
  const [shown, setShown] = useState(false);
  return (
    <span>
      {shown ? value : hidden}
      <button type="button" onClick={() => setShown(!shown)} className="ml-2 text-xs font-semibold text-cyan-300 hover:underline">
        {shown ? t('hide') : t('reveal')}
      </button>
    </span>
  );
}

const Empty = ({ text }: { text: string }) => <p className="text-sm text-slate-500">{text}</p>;

type Section = 'identity' | 'origin' | 'family' | 'contact' | 'work' | 'money' | 'visa' | 'vehicles' | 'firearms' | 'legal' | 'tax' | 'requests';

function RequestChange({ profile, onRefresh }: { profile: CitizenProfile; onRefresh?: () => void }) {
  const { t } = useT();
  const [field, setField] = useState<FieldKey>('fullName');
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const def = FIELDS[field];
  const history = profile.changeRequests ?? [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const res = await fetch('/api/changes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: profile.profileId, field, value }) });
    setBusy(false);
    if (res.ok) { setMsg({ ok: true, text: t('Request sent. It takes effect only after the admin approves it.') }); setValue(''); onRefresh?.(); }
    else setMsg({ ok: false, text: t((await res.json()).error || 'Request failed') });
  };

  return (
    <div className="space-y-5">
      <Card title={t('Request a change')}>
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-xs uppercase tracking-wider text-slate-400">{t('What do you want to change?')}
            <select value={field} onChange={(e) => { setField(e.target.value as FieldKey); setValue(''); setMsg(null); }} className={`${input} mt-1 normal-case`}>
              {FIELD_KEYS.map((k) => <option key={k} value={k}>{t(LABELS[k])}</option>)}
            </select>
          </label>
          <p className="text-sm text-slate-400">{t('Current')}: <span className="text-slate-200">{def.get(profile) || '—'}</span></p>
          <label className="block text-xs uppercase tracking-wider text-slate-400">{t('New value')}
            {def.type === 'select' ? (
              <select value={value} onChange={(e) => setValue(e.target.value)} className={`${input} mt-1 normal-case`}>
                <option value="">{t('Choose…')}</option>
                {def.options!.map((o) => <option key={o} value={o}>{t(o)}</option>)}
              </select>
            ) : (
              <input type={def.type} value={value} onChange={(e) => setValue(e.target.value)} className={`${input} mt-1 normal-case`} />
            )}
          </label>
          {msg && <p className={`text-sm ${msg.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{msg.text}</p>}
          <button disabled={busy || !value} className="rounded-xl bg-gradient-to-r from-violet-500 to-cyan-400 px-5 py-2.5 font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-50">{t('Send request')}</button>
        </form>
      </Card>
      <Card title={`${t('Your requests')} (${history.length})`}>
        {history.length === 0 && <Empty text={t('No requests yet')} />}
        {history.map((r) => (
          <Row key={r.id} label={t(LABELS[r.field as FieldKey] ?? r.field)}>
            <span className="text-slate-500 line-through">{r.oldValue || '—'}</span> → {r.newValue}{' '}
            <StatusBadge label={r.status === 'pending' ? 'Pending' : r.status === 'approved' ? 'Approved' : 'Rejected'} tone={r.status === 'pending' ? 'amber' : r.status === 'approved' ? 'green' : 'red'} />
          </Row>
        ))}
      </Card>
    </div>
  );
}

export default function ProfileDashboard({ profile, onRefresh }: { profile: CitizenProfile; onRefresh?: () => void }) {
  const { t, locale } = useT();
  const [section, setSection] = useState<Section | null>(null);
  const { personal, origin, family, financial, property, assets, legal } = profile;
  const usd = (n: number) => fmt(n, locale);
  const employment = profile.employment;
  const bank = profile.bank ?? [];
  const visa = profile.visa;
  const contact = profile.contact;
  const showVisa = Boolean(visa?.status) || legal.visaStatus !== 'Citizen';
  const pendingCount = (profile.changeRequests ?? []).filter((r) => r.status === 'pending').length;
  const initials = personal.fullName.split(' ').filter((w) => /^[A-Za-z]/.test(w)).map((w) => w[0]).slice(0, 2).join('');
  const net = financial.totalLiquidBalance + property.estimatedTotalPropertyValue - financial.activeLiabilities;

  const alerts: string[] = [];
  if (personal.idStatus !== 'Active') alerts.push(t('aId', { s: t(personal.idStatus).toLowerCase(), d: personal.idExpirationDate }));
  const badV = assets.vehicles.filter((v) => v.registrationStatus !== 'Valid').length;
  if (badV) alerts.push(t('aVeh', { n: badV }));
  if (legal.convictions.some((c) => c.status === 'Active')) alerts.push(t('aConv'));
  if (visa && ['Expired', 'Denied', 'Revoked'].includes(visa.status)) alerts.push(t('Your visa needs attention: {s}', { s: t(visa.status).toLowerCase() }));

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
  const taxLabel = taxState === 'paid' ? t('tPaidFull') : taxState === 'over' ? t('tOver', { n: -days }) : tax.dueDate ? t('tSoon', { n: days }) : '';

  const tiles: { key: Section; title: string; summary: string }[] = [
    { key: 'identity', title: t('cIdentity'), summary: `${t(personal.maritalStatus)} · ID ${t(personal.idStatus)}` },
    { key: 'origin', title: t('cOrigin'), summary: t(origin.bornInUSA ? 'bornUSA' : 'moved') },
    { key: 'family', title: t('Family'), summary: `${t('children')}: ${family.children.length}` },
    { key: 'contact', title: t('Contact'), summary: contact?.email || contact?.phone || t('No contact details') },
    { key: 'work', title: t('Employment'), summary: employment?.position ? `${employment.position}${employment.companyName ? ' · ' + employment.companyName : ''}` : t('No employment on record') },
    { key: 'money', title: t('cFinance'), summary: `${usd(financial.totalLiquidBalance)} · ${t('{n} bank account(s)', { n: bank.length })}` },
    ...(showVisa ? [{ key: 'visa' as Section, title: t('Visa & immigration'), summary: visa?.status ? `${visa.type ? t(visa.type) + ' · ' : ''}${t(visa.status)}` : t(legal.visaStatus) }] : []),
    { key: 'vehicles', title: t('vehicles'), summary: String(assets.vehicles.length) },
    { key: 'firearms', title: t('firearms'), summary: String(assets.firearms.length) },
    { key: 'legal', title: t('legal'), summary: String(legal.convictions.length) },
    { key: 'tax', title: t('cTax'), summary: remaining === 0 ? t('tPaidFull') : `${t('tRemain')}: ${usd(remaining)}` },
    { key: 'requests', title: t('Request a change'), summary: pendingCount ? t('{n} pending', { n: pendingCount }) : t('Ask the admin to update a detail') },
  ];
  const current = tiles.find((x) => x.key === section);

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

      {!section && (
        <>
          {alerts.length > 0 && (
            <div role="alert" className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
              <p className="mb-1 font-semibold">{t('attention')}</p>
              <ul className="list-inside list-disc">{alerts.map((a) => <li key={a}>{a}</li>)}</ul>
            </div>
          )}
          {remaining > 0 && (
            <button type="button" onClick={() => setSection('tax')} className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border p-4 text-left text-sm ${TONE.box}`}>
              <span className="font-semibold text-white">{t('tWarnTitle')}: {usd(remaining)} {t('tRemain').toLowerCase()}</span>
              <span className={`font-semibold ${TONE.txt}`}>{taxLabel}</span>
            </button>
          )}
          <p className="pt-2 text-xs uppercase tracking-widest text-slate-500">{t('Choose what to view')}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {tiles.map((x) => (
              <button key={x.key} type="button" onClick={() => setSection(x.key)} className="group rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-left backdrop-blur-xl transition hover:border-cyan-400/40 hover:bg-white/[0.07]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{x.title}</span>
                  <span className="text-slate-500 transition group-hover:translate-x-1 group-hover:text-cyan-300">→</span>
                </div>
                <p className="mt-1 truncate text-sm text-slate-400">{x.summary}</p>
              </button>
            ))}
          </div>
        </>
      )}

      {section && (
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setSection(null)} className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-slate-200 hover:bg-white/10">{t('← Overview')}</button>
            <h2 className="text-xl font-semibold text-white">{current?.title}</h2>
          </div>

          {section === 'identity' && (
            <Card>
              <Row label={t('dob')}><Masked value={personal.dateOfBirth} /></Row>
              <Row label={t('address')}><Masked value={personal.currentAddress || '—'} /></Row>
              <Row label={t('marital')}>{t(personal.maritalStatus)}{personal.spouseName ? ` · ${personal.spouseName}` : ''}</Row>
              <Row label={t('idExp')}>{personal.idExpirationDate || '—'}</Row>
            </Card>
          )}

          {section === 'origin' && (
            <Card>
              <Row label={t('placeBirth')}>{origin.placeOfBirth || '—'}</Row>
              {origin.nationality && <Row label={t('Nationality')}>{origin.nationality}</Row>}
              <Row label={t('status')}>{t(origin.bornInUSA ? 'bornUSA' : 'moved')}</Row>
              {!origin.bornInUSA && origin.arrivalDate && <Row label={t('arrived')}>{origin.arrivalDate} · {t('yrs', { n: yearsSince(origin.arrivalDate) })}</Row>}
              {!origin.bornInUSA && origin.arrivalReason && <Row label={t('reason')}>{t(origin.arrivalReason)}</Row>}
            </Card>
          )}

          {section === 'family' && (
            <Card>
              <Row label={t('marital')}>{t(personal.maritalStatus)}{personal.spouseName ? ` · ${personal.spouseName}` : ''}</Row>
              <Row label={t('children')}>{family.children.length}</Row>
              {family.children.length === 0 && <Empty text={t('noChildren')} />}
              {family.children.map((c, i) => (
                <Row key={`${c.name}-${i}`} label={c.name || t('Child {n}', { n: i + 1 })}>{c.dateOfBirth ? `${t('age', { n: yearsSince(c.dateOfBirth) })} · ${t('bornAbbr')} ${c.dateOfBirth}` : '—'}</Row>
              ))}
            </Card>
          )}

          {section === 'contact' && (
            <Card>
              {!contact || (!contact.phone && !contact.email && !contact.emergencyName && !contact.emergencyPhone) ? <Empty text={t('No contact details')} /> : (
                <>
                  <Row label={t('Phone')}>{contact.phone || '—'}</Row>
                  <Row label={t('Email')}>{contact.email || '—'}</Row>
                  {(contact.emergencyName || contact.emergencyPhone) && <Row label={t('Emergency contact')}>{[contact.emergencyName, contact.emergencyPhone].filter(Boolean).join(' · ')}</Row>}
                </>
              )}
            </Card>
          )}

          {section === 'work' && (
            <Card>
              {!employment?.position && !employment?.companyName ? <Empty text={t('No employment on record')} /> : (
                <>
                  <Row label={t('Position')}>{employment?.position || '—'}</Row>
                  <Row label={t('Company')}>{employment?.companyName || '—'}</Row>
                  {employment?.isExecutive && (
                    <>
                      <Row label={t('Number of workers')}>{(employment.workers ?? 0).toLocaleString(locale)}</Row>
                      <Row label={t('Company worth')}>{usd(employment.companyWorth ?? 0)}</Row>
                      <Row label={t('Share in company')}>{employment.sharePercent ?? 0}%</Row>
                    </>
                  )}
                </>
              )}
            </Card>
          )}

          {section === 'money' && (
            <>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {([[t('sLiquid'), usd(financial.totalLiquidBalance)], [t('sProperty'), usd(property.estimatedTotalPropertyValue)], [t('sLiab'), usd(financial.activeLiabilities)], [t('sNet'), usd(net)]] as const).map(([l, v]) => (
                  <div key={l} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl">
                    <p className="text-[11px] uppercase tracking-widest text-slate-500">{l}</p>
                    <p className="mt-1 bg-gradient-to-r from-white to-slate-400 bg-clip-text text-xl font-semibold text-transparent">{v}</p>
                  </div>
                ))}
              </div>
              <Card>
                <Row label={t('credit')}>{financial.creditScore}</Row>
                <Row label={t('realEstate')}>{property.realEstateCount}</Row>
                <Row label={t('residence')}>{property.primaryResidence || '—'}</Row>
              </Card>
              <Card title={`${t('Bank accounts')} (${bank.length})`}>
                {bank.length === 0 && <Empty text={t('No bank accounts listed')} />}
                {bank.map((b, i) => (
                  <Row key={`${b.accountNumber}-${i}`} label={b.bankName || t('Bank')}>
                    {b.accountName} · <Masked value={b.accountNumber} hidden={`•••• ${b.accountNumber.slice(-4)}`} />
                  </Row>
                ))}
              </Card>
            </>
          )}

          {section === 'visa' && (
            <>
              <Card>
                <Row label={t('Immigration status')}><StatusBadge label={legal.visaStatus} /></Row>
                {visa?.status ? (
                  <>
                    <Row label={t('Visa type')}>{visa.type ? t(visa.type) : '—'}</Row>
                    <Row label={t('Visa status')}><StatusBadge label={visa.status} /></Row>
                    {visa.appliedDate && <Row label={t('Applied')}>{visa.appliedDate}</Row>}
                    {visa.expiryDate && <Row label={t('Expires')}>{visa.expiryDate}</Row>}
                  </>
                ) : <Empty text={t('No visa application on record')} />}
              </Card>
              {visa?.status && visa.note && (
                <div className={`rounded-2xl border p-4 text-sm ${VISA_BOX[visa.status]}`}>
                  <p className="font-semibold text-white">{t(visa.status === 'Processing' ? 'Possible reason it may not be approved' : 'Note from the immigration office')}</p>
                  <p className="mt-1 leading-relaxed text-slate-200">{visa.note}</p>
                </div>
              )}
              {visa?.status && (
                <div className={`rounded-2xl border p-4 text-sm ${VISA_BOX[visa.status]}`}>
                  <p className="font-semibold text-white">{t('What to do next')}</p>
                  <p className="mt-1 leading-relaxed text-slate-200">{visa.advice || t(ADVICE[visa.status], { d: visa.expiryDate || '—' })}</p>
                </div>
              )}
            </>
          )}

          {section === 'vehicles' && (
            <Card>
              {assets.vehicles.length === 0 && <Empty text={t('noneReg')} />}
              {assets.vehicles.map((v) => <Row key={v.plateNumber} label={v.plateNumber}>{v.year} {v.make} {v.model} <StatusBadge label={v.registrationStatus} /></Row>)}
            </Card>
          )}

          {section === 'firearms' && (
            <Card>
              {assets.firearms.length === 0 && <Empty text={t('noneReg')} />}
              {assets.firearms.map((f) => <Row key={f.registrationId} label={f.registrationId}>{f.make} {t(f.type)} ({f.caliber})</Row>)}
            </Card>
          )}

          {section === 'legal' && (
            <Card>
              {legal.convictions.length === 0 && <Empty text={t('noRecords')} />}
              {legal.convictions.map((c) => <Row key={`${c.offense}-${c.date}`} label={c.date}>{c.offense} <StatusBadge label={c.severity} /> <StatusBadge label={c.status} /></Row>)}
            </Card>
          )}

          {section === 'tax' && (
            <section className={`rounded-3xl border p-6 backdrop-blur-xl ${TONE.box}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">{t('cTax')}</h2>
                <span className={`text-sm font-semibold ${TONE.txt}`}>{taxLabel}</span>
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
                  <p className="mt-1 leading-relaxed text-slate-200">{t(taxState === 'over' ? 'tWarnOver' : 'tWarnDue', { a: usd(remaining), d: tax.dueDate || '—', n: -days })}</p>
                </div>
              )}
            </section>
          )}

          {section === 'requests' && <RequestChange profile={profile} onRefresh={onRefresh} />}
        </div>
      )}
    </div>
  );
}
