// app/api/profile/unlock/route.ts
import { NextResponse } from 'next/server';
import { getProfile } from '@/data/store';
import { ipOf, passMatches, rateLimited, setUserCookie } from '@/lib/auth';

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { id?: string; passcode?: string };
  const id = String(b.id ?? '').trim().toUpperCase();
  if (rateLimited(`unlock:${ipOf(req)}:${id}`, 8, 10 * 60_000)) {
    return NextResponse.json({ error: 'Too many attempts. Try again in 10 minutes.' }, { status: 429 });
  }
  const s = (await getProfile(id))?.secure;
  if (!s?.passHash || !s.passSalt || typeof b.passcode !== 'string' || !passMatches(b.passcode, s.passSalt, s.passHash)) {
    return NextResponse.json({ error: 'Wrong passcode' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  setUserCookie(res, id);
  return res;
}
