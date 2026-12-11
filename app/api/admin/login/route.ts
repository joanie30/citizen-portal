// app/api/admin/login/route.ts
import { NextResponse } from 'next/server';
import { COOKIE, MAX_AGE, clearFails, isAdmin, locked, makeToken, passcodeOk, recordFail } from '@/lib/auth';

const ipOf = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';

export async function GET() {
  return (await isAdmin()) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export async function POST(req: Request) {
  const ip = ipOf(req);
  if (locked(ip)) return NextResponse.json({ error: 'Too many attempts. Try again in 10 minutes.' }, { status: 429 });
  const { passcode } = (await req.json().catch(() => ({}))) as { passcode?: string };
  if (typeof passcode !== 'string' || !passcodeOk(passcode)) {
    recordFail(ip);
    return NextResponse.json({ error: 'Wrong passcode.' }, { status: 401 });
  }
  clearFails(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, makeToken(), { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: MAX_AGE });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE);
  return res;
}
