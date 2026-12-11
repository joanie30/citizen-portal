// app/api/locale/route.ts - detect visitor country -> language
import { NextResponse } from 'next/server';
import { langFromAcceptLanguage, langFromCountry } from '@/lib/i18n';

const isPrivate = (ip?: string) =>
  !ip || ip === '::1' || ip.startsWith('127.') || ip.startsWith('10.') || ip.startsWith('192.168.') || /^172\.(1[6-9]|2\d|3[01])\./.test(ip) || /^f[cd]/i.test(ip);

// ipapi.co with no IP geolocates the caller (the server), which equals the visitor when running locally.
async function lookup(ip?: string) {
  try {
    const res = await fetch(ip ? `https://ipapi.co/${ip}/country/` : 'https://ipapi.co/country/', { signal: AbortSignal.timeout(2500), cache: 'no-store' });
    const text = (await res.text()).trim();
    return /^[A-Z]{2}$/.test(text) ? text : undefined;
  } catch { return undefined; }
}

export async function GET(req: Request) {
  const h = req.headers;
  let country = h.get('x-vercel-ip-country') || h.get('cf-ipcountry') || undefined; // hosting-provided, no external call
  if (process.env.NODE_ENV !== 'production') country = new URL(req.url).searchParams.get('country')?.toUpperCase() || country; // testing: /?country=PT
  if (!country) {
    const ip = h.get('x-forwarded-for')?.split(',')[0].trim();
    country = await lookup(isPrivate(ip) ? undefined : ip);
  }
  const lang = (country && langFromCountry(country)) || langFromAcceptLanguage(h.get('accept-language')) || 'en';
  return NextResponse.json({ lang, country: country ?? null }, { headers: { 'Cache-Control': 'no-store' } });
}
