// app/api/admin/profiles/[id]/passcode/route.ts - admin issues a temporary passcode or removes the passcode
import { randomBytes } from 'crypto';
import { NextResponse } from 'next/server';
import { getProfile, saveProfile } from '@/data/store';
import { hashPass, isAdmin } from '@/lib/auth';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const p = await getProfile(id);
  if (!p) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
  const { action } = (await req.json().catch(() => ({}))) as { action?: string };

  if (action === 'remove') {
    await saveProfile({ ...p, secure: { ...p.secure, passHash: undefined, passSalt: undefined, resetRequestedAt: undefined } });
    return NextResponse.json({ ok: true });
  }
  if (action === 'temp') {
    const temp = Array.from(randomBytes(8)).map((b) => ALPHABET[b % ALPHABET.length]).join('');
    await saveProfile({ ...p, secure: { ...p.secure, ...hashPass(temp), resetRequestedAt: undefined } });
    return NextResponse.json({ ok: true, passcode: temp }); // shown to the admin once, never stored in readable form
  }
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
