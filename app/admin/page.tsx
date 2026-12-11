// app/admin/page.tsx
'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import PhotoUpload from '@/components/PhotoUpload';
import ListEditor, { inputCls as input } from '@/components/ListEditor';
import StatusBadge from '@/components/StatusBadge';
import { useT } from '@/components/I18nProvider';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { CitizenProfile, Conviction, Firearm, Vehicle } from '@/types';

type Draft = Omit<CitizenProfile, 'profileId'>;
type Row = { profileId: string; fullName: string; idStatus: string; visaStatus: string; photo?: string; hasPasscode?: boolean; resetRequested?: boolean };

const blankDraft = (): Draft => ({
  personal: { fullName: '', dateOfBirth: '', currentAddress: '', idStatus: 'Active', idExpirationDate: '', maritalStatus: 'Single', spouseName: '' },
  origin: { bornInUSA: true, placeOfBirth: '', arrivalDate: '', arrivalReason: 'Work' },
  family: { children: [] },
  financial: { totalLiquidBalance: 0, creditScore: 650, activeLiabilities: 0 },
  property: { realEstateCount: 0, estimatedTotalPropertyValue: 0, primaryResidence: '' },
  assets: { vehicles: [], firearms: [] },
  legal: { visaStatus: 'Citizen', convictions: [] },
  tax: { totalAssessed: 0, totalPaid: 0, dueDate: '' },
});

const shell = 'rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl';
const cap = 'mb-1 block text-xs font-medium uppercase tracking-wider text-slate-400';

function F({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return <label className={wide ? 'sm:col-span-2' : ''}><span className={cap}>{label}</span>{children}</label>;
}
function Sel({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  const { t } = useT();
  return <select value={value} onChange={(e) => onChange(e.target.value)} className={input}>{options.map((o) => <option key={o} value={o}>{t(o)}</option>)}</select>;
}

export default function AdminPage() {
  const { t } = useT();
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [pass, setPass] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [d, setD] = useState<Draft>(blankDraft());
  const [photo, setPhoto] = useState<string>();
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/profiles');
    if (res.status === 401) { setAuthed(false); return; }
    setRows(await res.json());
  }, []);

  useEffect(() => {
    fetch('/api/admin/login').then((r) => { setAuthed(r.ok); if (r.ok) load(); setChecking(false); });
  }, [load]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode: pass }) });
    if (res.ok) { setAuthed(true); setPass(''); setMsg(null); load(); }
    else setMsg({ ok: false, text: res.status === 429 ? t('eLocked') : t('eWrong') });
  };
  const logout = async () => { await fetch('/api/admin/login', { method: 'DELETE' }); setAuthed(false); };

  const reset = () => { setD(blankDraft()); setPhoto(undefined); setEditing(null); };

  const edit = async (id: string) => {
    const res = await fetch(`/api/admin/profiles/${id}`);
    if (!res.ok) return setMsg({ ok: false, text: t('eLoad') });
    const { profileId, photo: ph, ...rest } = (await res.json()) as CitizenProfile;
    setD({ ...rest, tax: rest.tax ?? { totalAssessed: 0, totalPaid: 0, dueDate: '' }, personal: { ...rest.personal, spouseName: rest.personal.spouseName ?? '' }, origin: { ...rest.origin, arrivalDate: rest.origin.arrivalDate ?? '', arrivalReason: rest.origin.arrivalReason ?? 'Work' } });
    setPhoto(ph); setEditing(profileId); setMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (id: string) => {
    if (!confirm(t('confirmDel', { id }))) return;
    const res = await fetch(`/api/admin/profiles/${id}`, { method: 'DELETE' });
    if (res.ok) { if (editing === id) reset(); setMsg({ ok: true, text: `${t('deleted')} ${id}` }); load(); }
  };

  const passcodeAction = async (id: string, action: 'temp' | 'remove') => {
    const res = await fetch(`/api/admin/profiles/${id}/passcode`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) });
    const data = await res.json();
    if (!res.ok) return setMsg({ ok: false, text: data.error || 'Failed' });
    setMsg({ ok: true, text: action === 'temp' ? `Temporary passcode for ${id}: ${data.passcode} (shown once, send it to the citizen)` : `Passcode removed for ${id}` });
    load();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(editing ? `/api/admin/profiles/${editing}` : '/api/admin/profiles', {
      method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, photo }),
    });
    const data = await res.json();
    if (!res.ok) return setMsg({ ok: false, text: data.error || t('eSave') });
    setMsg({ ok: true, text: `${editing ? t('updated') : t('created')} ${data.profileId}` });
    reset(); load();
  };

  const setP = (k: keyof Draft['personal'], v: string) => setD({ ...d, personal: { ...d.personal, [k]: v } });
  const setO = (k: keyof Draft['origin'], v: string | boolean) => setD({ ...d, origin: { ...d.origin, [k]: v } });
  const setFin = (k: keyof Draft['financial'], v: number) => setD({ ...d, financial: { ...d.financial, [k]: v } });
  const setTax = (k: keyof Draft['tax'], v: string | number) => setD({ ...d, tax: { ...d.tax, [k]: v } });
  const setPr = (k: keyof Draft['property'], v: string | number) => setD({ ...d, property: { ...d.property, [k]: v } });

  if (checking) return null;

  if (!authed) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="absolute right-4 top-4"><LanguageSwitcher /></div>
        <form onSubmit={login} className={`${shell} w-full max-w-sm`}>
          <h1 className="text-2xl font-semibold text-white">{t('aAccess')}</h1>
          <p className="mt-1 text-sm text-slate-400">{t('aEnter')}</p>
          <input type="password" autoFocus value={pass} onChange={(e) => setPass(e.target.value)} placeholder={t('passcode')} className={`${input} mt-5`} />
          {msg && <p className="mt-3 text-sm text-rose-300">{msg.text}</p>}
          <button className="mt-5 w-full rounded-xl bg-gradient-to-r from-violet-500 to-cyan-400 py-2.5 font-semibold text-slate-950">{t('signIn')}</button>
          <Link href="/" className="mt-4 block text-center text-sm text-slate-500 hover:text-slate-300">{t('back')}</Link>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-semibold tracking-tight text-white">{t('aTitle')}</h1>
        <div className="flex gap-2">
          <LanguageSwitcher />
          <Link href="/" className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm hover:bg-white/10">{t('portal')}</Link>
          <button onClick={logout} className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm hover:bg-white/10">{t('signOut')}</button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <form onSubmit={submit} className={`${shell} space-y-5 lg:col-span-3`}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">{editing ? <>{t('editing')} <span className="font-mono text-cyan-300">{editing}</span></> : t('uploadNew')}</h2>
            {editing && <button type="button" onClick={reset} className="text-sm text-slate-400 hover:text-white">{t('cancelEdit')}</button>}
          </div>
          <PhotoUpload value={photo} onChange={setPhoto} />

          <div className="grid gap-4 sm:grid-cols-2">
            <F label={t('fullName') + ' *'} wide><input required value={d.personal.fullName} onChange={(e) => setP('fullName', e.target.value)} className={input} /></F>
            <F label={t('dob') + ' *'}><input required type="date" value={d.personal.dateOfBirth} onChange={(e) => setP('dateOfBirth', e.target.value)} className={input} /></F>
            <F label={t('marital')}><Sel value={d.personal.maritalStatus} options={['Single', 'Married', 'Divorced', 'Widowed']} onChange={(v) => setP('maritalStatus', v)} /></F>
            {d.personal.maritalStatus === 'Married' && <F label={t('spouse')} wide><input value={d.personal.spouseName ?? ''} onChange={(e) => setP('spouseName', e.target.value)} className={input} /></F>}
            <F label={t('address')} wide><input value={d.personal.currentAddress} onChange={(e) => setP('currentAddress', e.target.value)} className={input} /></F>
            <F label={t('idStatus')}><Sel value={d.personal.idStatus} options={['Active', 'Expired', 'Pending Renewal']} onChange={(v) => setP('idStatus', v)} /></F>
            <F label={t('idExp')}><input type="date" value={d.personal.idExpirationDate} onChange={(e) => setP('idExpirationDate', e.target.value)} className={input} /></F>
            <F label={t('immigration')}><Sel value={d.legal.visaStatus} options={['Citizen', 'Permanent Resident', 'Visa Holder', 'None']} onChange={(v) => setD({ ...d, legal: { ...d.legal, visaStatus: v as Draft['legal']['visaStatus'] } })} /></F>
          </div>

          <fieldset className="space-y-4 rounded-2xl border border-white/10 p-4">
            <legend className="px-2 text-xs font-medium uppercase tracking-wider text-slate-400">{t('cOrigin')}</legend>
            <div className="flex gap-2">
              {[true, false].map((b) => (
                <button type="button" key={String(b)} onClick={() => setO('bornInUSA', b)} className={`flex-1 rounded-xl px-3 py-2 text-sm transition ${d.origin.bornInUSA === b ? 'bg-cyan-400/20 text-cyan-200 ring-1 ring-cyan-400/40' : 'bg-white/5 text-slate-400'}`}>
                  {b ? t('bornUSA') : t('moved')}
                </button>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <F label={t('placeBirth')} wide><input value={d.origin.placeOfBirth} onChange={(e) => setO('placeOfBirth', e.target.value)} placeholder="City, Country" className={input} /></F>
              {!d.origin.bornInUSA && (
                <>
                  <F label={t('arrived')}><input type="date" value={d.origin.arrivalDate ?? ''} onChange={(e) => setO('arrivalDate', e.target.value)} className={input} /></F>
                  <F label={t('reason')}><Sel value={d.origin.arrivalReason ?? 'Work'} options={['Work', 'Family', 'Study', 'Asylum', 'Other']} onChange={(v) => setO('arrivalReason', v)} /></F>
                </>
              )}
            </div>
          </fieldset>

          <ListEditor title={t('children')} items={d.family.children} onChange={(children) => setD({ ...d, family: { children } })} blank={{ name: '', dateOfBirth: '' }}
            fields={[{ key: 'name', label: t('name') }, { key: 'dateOfBirth', label: t('dob'), type: 'date' }]} />

          <fieldset className="rounded-2xl border border-white/10 p-4">
            <legend className="px-2 text-xs font-medium uppercase tracking-wider text-slate-400">{t('cFinance')}</legend>
            <div className="grid gap-4 sm:grid-cols-3">
              <F label={t('sLiquid') + ' ($)'}><input type="number" min={0} value={d.financial.totalLiquidBalance} onChange={(e) => setFin('totalLiquidBalance', +e.target.value)} className={input} /></F>
              <F label={t('credit')}><input type="number" min={300} max={850} value={d.financial.creditScore} onChange={(e) => setFin('creditScore', +e.target.value)} className={input} /></F>
              <F label={t('sLiab') + ' ($)'}><input type="number" min={0} value={d.financial.activeLiabilities} onChange={(e) => setFin('activeLiabilities', +e.target.value)} className={input} /></F>
              <F label={t('realEstate')}><input type="number" min={0} value={d.property.realEstateCount} onChange={(e) => setPr('realEstateCount', +e.target.value)} className={input} /></F>
              <F label={t('sProperty') + ' ($)'}><input type="number" min={0} value={d.property.estimatedTotalPropertyValue} onChange={(e) => setPr('estimatedTotalPropertyValue', +e.target.value)} className={input} /></F>
              <F label={t('residence')}><input value={d.property.primaryResidence} onChange={(e) => setPr('primaryResidence', e.target.value)} className={input} /></F>
            </div>
          </fieldset>

          <fieldset className="rounded-2xl border border-white/10 p-4">
            <legend className="px-2 text-xs font-medium uppercase tracking-wider text-slate-400">{t('cTax')}</legend>
            <div className="grid gap-4 sm:grid-cols-3">
              <F label={t('tAssessed') + ' ($)'}><input type="number" min={0} value={d.tax.totalAssessed} onChange={(e) => setTax('totalAssessed', +e.target.value)} className={input} /></F>
              <F label={t('tPaid') + ' ($)'}><input type="number" min={0} value={d.tax.totalPaid} onChange={(e) => setTax('totalPaid', +e.target.value)} className={input} /></F>
              <F label={t('tDeadline')}><input type="date" value={d.tax.dueDate} onChange={(e) => setTax('dueDate', e.target.value)} className={input} /></F>
            </div>
          </fieldset>

          <ListEditor<Vehicle> title={t('vehicles')} items={d.assets.vehicles} onChange={(vehicles) => setD({ ...d, assets: { ...d.assets, vehicles } })}
            blank={{ make: '', model: '', year: new Date().getFullYear(), plateNumber: '', registrationStatus: 'Valid' }}
            fields={[{ key: 'make', label: t('make') }, { key: 'model', label: t('model') }, { key: 'year', label: t('year'), type: 'number' }, { key: 'plateNumber', label: t('plate') }, { key: 'registrationStatus', label: t('registration'), options: ['Valid', 'Expired', 'Suspended'] }]} />

          <ListEditor<Firearm> title={t('firearms')} items={d.assets.firearms} onChange={(firearms) => setD({ ...d, assets: { ...d.assets, firearms } })}
            blank={{ type: 'Handgun', make: '', caliber: '', registrationId: '' }}
            fields={[{ key: 'type', label: t('type'), options: ['Handgun', 'Rifle', 'Shotgun', 'Other'] }, { key: 'make', label: t('make') }, { key: 'caliber', label: t('caliber') }, { key: 'registrationId', label: t('regId') }]} />

          <ListEditor<Conviction> title={t('convictions')} items={d.legal.convictions} onChange={(convictions) => setD({ ...d, legal: { ...d.legal, convictions } })}
            blank={{ offense: '', date: '', severity: 'Infraction', status: 'Active' }}
            fields={[{ key: 'offense', label: t('offense') }, { key: 'date', label: t('date'), type: 'date' }, { key: 'severity', label: t('severity'), options: ['Infraction', 'Misdemeanor', 'Felony'] }, { key: 'status', label: t('status'), options: ['Active', 'Served', 'Expunged'] }]} />

          {msg && <p className={`text-sm ${msg.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{msg.text}</p>}
          <button className="w-full rounded-2xl bg-gradient-to-r from-violet-500 to-cyan-400 py-3 font-semibold text-slate-950 hover:brightness-110">{editing ? t('save') : t('uploadBtn')}</button>
        </form>

        <aside className={`${shell} h-fit lg:col-span-2`}>
          <h2 className="mb-4 text-lg font-semibold text-white">{t('profiles')} <span className="text-slate-500">({rows.length})</span></h2>
          {rows.length === 0 && <p className="text-sm text-slate-500">{t('noProfiles')}</p>}
          <ul className="space-y-3">
            {rows.map((r) => (
              <li key={r.profileId} className={`rounded-2xl p-3 ${editing === r.profileId ? 'bg-cyan-400/10 ring-1 ring-cyan-400/30' : 'bg-white/5'}`}>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10 text-sm font-semibold">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {r.photo ? <img src={r.photo} alt="" className="h-full w-full object-cover" /> : r.fullName[0]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{r.fullName}</p>
                    <p className="font-mono text-xs text-slate-500">{r.profileId}</p>
                  </div>
                  <StatusBadge label={r.idStatus} />
                </div>
                {(r.hasPasscode || r.resetRequested) && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 pl-14 text-xs">
                    {r.hasPasscode && <StatusBadge label="Passcode set" tone="blue" />}
                    {r.resetRequested && <StatusBadge label="Reset requested" tone="amber" />}
                  </div>
                )}
                <div className="mt-2 flex gap-4 pl-14 text-xs">
                  <button onClick={() => edit(r.profileId)} className="text-cyan-300 hover:underline">{t('edit')}</button>
                  <button onClick={() => remove(r.profileId)} className="text-rose-300 hover:underline">{t('del')}</button>
                  <button onClick={() => passcodeAction(r.profileId, 'temp')} className="text-amber-300 hover:underline">Temp passcode</button>
                  {r.hasPasscode && <button onClick={() => passcodeAction(r.profileId, 'remove')} className="text-slate-400 hover:underline">Remove passcode</button>}
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  );
}
