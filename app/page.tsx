// app/page.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import AccessPanel from '@/components/AccessPanel';
import ProfileDashboard from '@/components/ProfileDashboard';
import { TERMS_KEY } from '@/components/TermsGate';
import { useT } from '@/components/I18nProvider';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { CitizenProfile } from '@/types';

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]{5,19}$/;

export default function Home() {
  const { t } = useT();
  const [searchId, setSearchId] = useState('');
  const [profile, setProfile] = useState<CitizenProfile | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [locked, setLocked] = useState('');
  const [recent, setRecent] = useState<string[]>([]);

  const search = async (raw: string) => {
    const id = raw.trim().toUpperCase();
    setError(''); setProfile(null); setLocked('');
    if (!ID_PATTERN.test(id)) return setError(t('eFormat'));
    setSearchId(id); setLoading(true);
    try {
      const res = await fetch(`/api/profile?id=${encodeURIComponent(id)}`);
      const data = await res.json();
      if (res.status === 401 && data.locked) setLocked(id);
      else if (!res.ok) setError(res.status === 404 ? t('eNotFound') : res.status === 400 ? t('eFormat') : t('eConnect'));
      else { setProfile(data); setRecent((r) => [id, ...r.filter((x) => x !== id)].slice(0, 5)); }
    } catch {
      setError(t('eConnect'));
    } finally {
      setLoading(false);
    }
  };

  // reload the profile without leaving the section the person is viewing
  const refresh = async (id: string) => {
    const res = await fetch(`/api/profile?id=${encodeURIComponent(id)}`);
    if (res.ok) setProfile(await res.json());
  };

  const chip = 'rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-xs text-slate-300 transition hover:bg-white/10';

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <nav className="mb-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-500 to-cyan-400" />
          <span className="font-semibold tracking-tight text-white">{t('brand')}</span>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Link href="/register" className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-slate-200 transition hover:bg-white/10">{t('Register')}</Link>
        </div>
      </nav>

      <header className="text-center">
        <h1 className="bg-gradient-to-b from-white to-slate-400 bg-clip-text text-5xl font-semibold tracking-tight text-transparent md:text-6xl">
          {t('title')}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-slate-400">{t('subtitle')}</p>
      </header>

      <form onSubmit={(e) => { e.preventDefault(); search(searchId); }} className="mx-auto mt-10 flex max-w-2xl gap-2 rounded-2xl border border-white/10 bg-white/5 p-2 backdrop-blur-xl focus-within:border-cyan-400/50">
        <input
          value={searchId}
          onChange={(e) => setSearchId(e.target.value)}
          placeholder={t('placeholder')}
          aria-label="Profile ID"
          className="flex-grow bg-transparent px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none"
        />
        <button disabled={loading} className="rounded-xl bg-gradient-to-r from-violet-500 to-cyan-400 px-6 py-3 font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-50">
          {loading ? t('searching') : t('search')}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
        {recent.length > 0 && <span className="ml-3">{t('recent')}</span>}
        {recent.map((id) => <button key={id} onClick={() => search(id)} className={`${chip} !border-cyan-400/20 !text-cyan-300`}>{id}</button>)}
      </div>

      {error && <div role="alert" className="mx-auto mt-8 max-w-2xl rounded-2xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200">{error}</div>}

      {loading && (
        <div className="mt-10 grid animate-pulse grid-cols-2 gap-4" aria-label="Loading">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-3xl bg-white/5" />)}
        </div>
      )}

      {locked && <AccessPanel key={locked} id={locked} mode="locked" onDone={() => search(locked)} />}

      {profile && <ProfileDashboard profile={profile} onRefresh={() => refresh(profile.profileId)} />}
      {profile?.security?.hasFace && !profile.security.hasPasscode && (
        <AccessPanel key={profile.profileId} id={profile.profileId} mode="secure" onDone={() => search(profile.profileId)} />
      )}

      <footer className="mt-20 text-center text-xs text-slate-600">
        {t('demo')}{' '}
        <button onClick={() => { localStorage.removeItem(TERMS_KEY); location.reload(); }} className="underline hover:text-slate-400">
          {t('terms')}
        </button>
      </footer>
    </main>
  );
}
