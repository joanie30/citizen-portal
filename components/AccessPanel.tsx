// components/AccessPanel.tsx - unlock with passcode, or verify face to set / reset a passcode
'use client';

import { useState } from 'react';
import { useT } from './I18nProvider';
import FaceScan, { FaceResult } from './FaceScan';

type Step = 'offer' | 'unlock' | 'scan' | 'newpass' | 'nomatch' | 'requested';
const box = 'mx-auto mt-8 max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-center backdrop-blur-xl';
const field = 'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none';
const primary = 'rounded-xl bg-gradient-to-r from-violet-500 to-cyan-400 px-5 py-2.5 font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-50';
const link = 'text-sm text-cyan-300 hover:underline';

const post = (url: string, body: unknown) =>
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export default function AccessPanel({ id, mode, onDone }: { id: string; mode: 'locked' | 'secure'; onDone: () => void }) {
  const { t } = useT();
  const [step, setStep] = useState<Step>(mode === 'locked' ? 'unlock' : 'offer');
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [token, setToken] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    const res = await post('/api/profile/unlock', { id, passcode: pass });
    setBusy(false);
    if (res.ok) onDone(); else setErr((await res.json()).error);
  };

  const onFace = async (r: FaceResult) => {
    const res = await post('/api/recover', { action: 'face', id, descriptor: r.descriptor });
    const d = await res.json();
    if (res.ok) { setToken(d.token); setStep('newpass'); } else { setErr(d.error); setStep('nomatch'); }
  };

  const setNew = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (pass !== pass2) return setErr(t('Passcodes do not match'));
    setBusy(true);
    const res = await post('/api/recover', { action: 'reset', id, token, passcode: pass });
    setBusy(false);
    if (res.ok) onDone(); else setErr((await res.json()).error);
  };

  const askAdmin = async () => { await post('/api/recover', { action: 'request', id }); setStep('requested'); };

  return (
    <div className={box}>
      {step === 'offer' && (
        <>
          <p className="text-sm text-slate-300">{t('Protect this profile with a passcode. You will verify your face first.')}</p>
          <button className={`${primary} mt-4`} onClick={() => setStep('scan')}>{t('Secure with passcode')}</button>
        </>
      )}

      {step === 'unlock' && (
        <form onSubmit={unlock} className="space-y-3">
          <h2 className="text-lg font-semibold text-white">{t('This profile is protected')}</h2>
          <input type="password" autoFocus value={pass} onChange={(e) => setPass(e.target.value)} placeholder={t('Passcode')} className={field} />
          {err && <p className="text-sm text-rose-300">{t(err)}</p>}
          <button disabled={busy || !pass} className={`${primary} w-full`}>{t('Unlock')}</button>
          <button type="button" className={link} onClick={() => { setErr(''); setStep('scan'); }}>{t('Forgot passcode?')}</button>
        </form>
      )}

      {step === 'scan' && (
        <>
          <h2 className="mb-4 text-lg font-semibold text-white">{t('Verify your face')}</h2>
          <FaceScan onComplete={onFace} onGiveUp={() => { setErr('The scan could not be completed.'); setStep('nomatch'); }} />
        </>
      )}

      {step === 'newpass' && (
        <form onSubmit={setNew} className="space-y-3">
          <h2 className="text-lg font-semibold text-emerald-300">{t('Face verified')}</h2>
          <p className="text-sm text-slate-400">{t('Choose a new passcode (4 characters or more).')}</p>
          <input type="password" autoFocus value={pass} onChange={(e) => setPass(e.target.value)} placeholder={t('New passcode')} className={field} />
          <input type="password" value={pass2} onChange={(e) => setPass2(e.target.value)} placeholder={t('Repeat passcode')} className={field} />
          {err && <p className="text-sm text-rose-300">{t(err)}</p>}
          <button disabled={busy || pass.length < 4} className={`${primary} w-full`}>{t('Save passcode')}</button>
        </form>
      )}

      {step === 'nomatch' && (
        <div className="space-y-3">
          <p className="text-sm text-rose-300">{t(err || 'Face did not match')}</p>
          <button className={primary} onClick={() => { setErr(''); setStep('scan'); }}>{t('Try again')}</button>
          <div><button className={link} onClick={askAdmin}>{t('Ask the admin for help')}</button></div>
        </div>
      )}

      {step === 'requested' && <p className="text-sm text-emerald-300">{t('Request sent. The admin will contact you with a temporary passcode.')}</p>}
    </div>
  );
}
