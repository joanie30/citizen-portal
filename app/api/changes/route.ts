// app/api/changes/route.ts - a citizen asks for a change; it stays pending until an admin approves it
import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { getProfile, saveProfile } from '@/data/store';
import { ipOf, rateLimited, userUnlocked } from '@/lib/auth';
import { FIELDS, FieldKey, validValue } from '@/lib/changes';
import { ID_PATTERN } from '@/lib/profileUtils';
import { ChangeRequest } from '@/types';

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const id = String(b.id ?? '').trim().toUpperCase();
  if (!ID_PATTERN.test(id)) return fail('Invalid ID');
  if (rateLimited(`change:${ipOf(req)}:${id}`, 10, 60 * 60_000)) return fail('Too many requests. Try again later.', 429);
  const p = await getProfile(id);
  if (!p) return fail('Profile not found', 404);
  if (p.secure?.passHash && !(await userUnlocked(id))) return fail('Passcode required', 401);
  if (!validValue(String(b.field), b.value)) return fail('That value is not valid for this field');

  const field = String(b.field) as FieldKey;
  const newValue = (b.value as string).trim();
  const existing = p.changeRequests ?? [];
  if (existing.filter((r) => r.status === 'pending').length >= 10) return fail('You already have 10 pending requests');
  const oldValue = FIELDS[field].get(p);
  if (oldValue === newValue) return fail('That is already the current value');

  const request: ChangeRequest = { id: randomUUID(), field, oldValue, newValue, status: 'pending', createdAt: Date.now() };
  await saveProfile({ ...p, changeRequests: [request, ...existing].slice(0, 50) });
  return NextResponse.json({ ok: true });
}
