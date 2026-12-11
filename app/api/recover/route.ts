// app/api/recover/route.ts - face verification -> reset token -> new passcode, or ask the admin
import { NextResponse } from 'next/server';
import { getProfile, saveProfile } from '@/data/store';
import { hashPass, ipOf, rateLimited, readToken, setUserCookie, signToken } from '@/lib/auth';
import { faceDistance, ID_PATTERN, isDescriptor } from '@/lib/profileUtils';

const MATCH = 0.5; // lower = stricter
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const id = String(b.id ?? '').trim().toUpperCase();
  if (!ID_PATTERN.test(id)) return fail('Invalid ID', 400);
  if (rateLimited(`recover:${ipOf(req)}:${id}`, 10, 10 * 60_000)) return fail('Too many attempts. Try again later.', 429);
  const p = await getProfile(id);
  if (!p) return fail('Profile not found', 404);

  if (b.action === 'face') {
    if (!p.secure?.face || !isDescriptor(b.descriptor)) return fail('Face verification is not available for this profile', 400);
    if (faceDistance(p.secure.face, b.descriptor) >= MATCH) return fail('Face did not match', 403);
    return NextResponse.json({ ok: true, token: signToken('reset', id, 10 * 60_000) });
  }

  if (b.action === 'reset') {
    const pc = b.passcode;
    if (readToken('reset', String(b.token ?? '')) !== id) return fail('Verification expired. Please scan again.', 403);
    if (typeof pc !== 'string' || pc.length < 4 || pc.length > 64) return fail('Passcode must be 4 to 64 characters', 400);
    await saveProfile({ ...p, secure: { ...p.secure, ...hashPass(pc), resetRequestedAt: undefined } });
    const res = NextResponse.json({ ok: true });
    setUserCookie(res, id);
    return res;
  }

  if (b.action === 'request') {
    await saveProfile({ ...p, secure: { ...p.secure, resetRequestedAt: Date.now() } });
    return NextResponse.json({ ok: true });
  }

  return fail('Unknown action', 400);
}
