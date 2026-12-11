// app/api/admin/profiles/[id]/route.ts
import { NextResponse } from 'next/server';
import { deleteProfile, getProfile, saveProfile } from '@/data/store';
import { isAdmin } from '@/lib/auth';
import { sanitize } from '@/lib/validate';
import { ID_PATTERN, publicProfile } from '@/lib/profileUtils';

type Ctx = { params: Promise<{ id: string }> };
const deny = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
const missing = () => NextResponse.json({ error: 'Profile not found' }, { status: 404 });

export async function GET(_: Request, { params }: Ctx) {
  if (!(await isAdmin())) return deny();
  const profile = await getProfile((await params).id);
  return profile ? NextResponse.json(publicProfile(profile)) : missing();
}

export async function PUT(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return deny();
  const { id } = await params;
  const existing = await getProfile(id);
  if (!existing) return missing();
  const body = (await req.json().catch(() => null)) as { profileId?: unknown } | null;
  const clean = sanitize(body);
  if (typeof clean === 'string') return NextResponse.json({ error: clean }, { status: 400 });
  const wanted = (typeof body?.profileId === 'string' ? body.profileId.trim().toUpperCase() : '') || id;
  if (wanted !== id) {
    if (!ID_PATTERN.test(wanted)) return NextResponse.json({ error: 'ID number must be 6 to 20 letters, digits or dashes' }, { status: 400 });
    if (await getProfile(wanted)) return NextResponse.json({ error: 'That ID number is already used' }, { status: 409 });
  }
  // keep passcode, face template, change requests and flags
  const updated = { ...clean, profileId: wanted, secure: existing.secure, demo: existing.demo, changeRequests: existing.changeRequests };
  await saveProfile(updated);
  if (wanted !== id) await deleteProfile(id);
  return NextResponse.json(publicProfile(updated));
}

export async function DELETE(_: Request, { params }: Ctx) {
  if (!(await isAdmin())) return deny();
  return (await deleteProfile((await params).id)) ? NextResponse.json({ ok: true }) : missing();
}
