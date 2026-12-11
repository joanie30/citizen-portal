// app/register/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import FaceScan, { FaceResult } from '@/components/FaceScan';
import { useT } from '@/components/I18nProvider';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { preloadFaceScan } from '@/lib/preload';

type Stage = 'form' | 'scan' | 'review' | 'done';
const field = 'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none [color-scheme:dark]';
const cap = 'mb-1 block text-xs font-medium uppercase tracking-wider text-slate-400';
const primary = 'w-full rounded-2xl bg-gradient-to-r from-violet-500 to-cyan-400 px-6 py-3.5 font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-50';

export default function RegisterPage() {
  const { t } = useT();
  const [stage, setStage] = useState<Stage>('form');
  const [f, setF] = useState({ id: '', fullName: '', dateOfBirth: '', passcode: '', email: '', phone: '' });
  const [face, setFace] = useState<FaceResult>();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  // start downloading the face scan while the person fills in the form
  useEffect(() => { preloadFaceScan(); }, []);

  const start = (e: React.FormEvent) => {
    e.preventDefault();
    const id = f.id.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-]{5,19}$/.test(id)) return setErr(t('ID number must be 6 to 20 letters, digits or dashes.'));
    if (f.passcode && f.passcode.length < 4) return setErr(t('A passcode needs at least 4 characters, or leave it empty.'));
    setErr(''); setF({ ...f, id }); setStage('scan');
  };

  const submit = async () => {
    if (!face) return;
    setBusy(true); setErr('');
    const res = await fetch('/api/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...f, passcode: f.passcode || undefined, descriptor: face.descriptor, photo: face.photo }),
    });
    setBusy(false);
    if (res.ok) setStage('done'); else { setErr((await res.json()).error || 'Registration failed'); }
  };

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <nav className="mb-10 flex items-center justify-between">
        <Link href="/" className="text-sm text-slate-400 hover:text-white">{t('← Back')}</Link>
        <LanguageSwitcher />
      </nav>
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-8 backdrop-blur-xl">
        <h1 className="bg-gradient-to-b from-white to-slate-400 bg-clip-text text-3xl font-semibold tracking-tight text-transparent">{t('Register')}</h1>

        {stage === 'form' && (
          <form onSubmit={start} className="mt-6 space-y-4">
            <label className="block"><span className={cap}>{t('ID number')} *</span>
              <input required value={f.id} onChange={(e) => setF({ ...f, id: e.target.value })} placeholder="e.g. US-12345-A" className={field} /></label>
            <label className="block"><span className={cap}>{t('Full name')} *</span>
              <input required value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} className={field} /></label>
            <label className="block"><span className={cap}>{t('Date of birth')} *</span>
              <input required type="date" value={f.dateOfBirth} onChange={(e) => setF({ ...f, dateOfBirth: e.target.value })} className={field} /></label>
            <label className="block"><span className={cap}>{t('Passcode (optional)')}</span>
              <input type="password" value={f.passcode} onChange={(e) => setF({ ...f, passcode: e.target.value })} placeholder={t('Leave empty for no passcode')} className={field} /></label>
            <label className="block"><span className={cap}>{t('Email (optional)')}</span>
              <input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={field} /></label>
            <label className="block"><span className={cap}>{t('Phone (optional)')}</span>
              <input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className={field} /></label>
            <p className="rounded-2xl border border-white/10 bg-black/20 p-4 text-xs leading-relaxed text-slate-400">
              {t('consent')}
            </p>
            {err && <p className="text-sm text-rose-300">{t(err)}</p>}
            <button className={primary}>{t('I consent. Start face scan')}</button>
          </form>
        )}

        {stage === 'scan' && (
          <div className="mt-6">
            <FaceScan onComplete={(r) => { setFace(r); setStage('review'); }} />
          </div>
        )}

        {stage === 'review' && face && (
          <div className="mt-6 space-y-4 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={face.photo} alt="Your profile photo" className="mx-auto h-40 w-40 rounded-3xl object-cover ring-1 ring-white/20" />
            <p className="text-sm text-emerald-300">{t('Liveness check passed')}</p>
            {err && <p className="text-sm text-rose-300">{t(err)}</p>}
            <button onClick={submit} disabled={busy} className={primary}>{busy ? t('Registering…') : t('Complete registration')}</button>
            <button onClick={() => { setFace(undefined); setStage('scan'); }} className="text-sm text-cyan-300 hover:underline">{t('Retake')}</button>
          </div>
        )}

        {stage === 'done' && (
          <div className="mt-6 space-y-4 text-center">
            <p className="text-emerald-300">{t('You are registered.')}</p>
            <p className="text-sm text-slate-400">{t('Your ID number is')} <span className="font-mono text-white">{f.id}</span>. {t('Use it to search for your profile.')}</p>
            <Link href="/" className={`${primary} block`}>{t('Go to the portal')}</Link>
          </div>
        )}
      </div>
    </main>
  );
}
