// app/api/admin/profiles/[id]/route.ts
import { NextResponse } from 'next/server';
import { deleteProfile, getProfile, saveProfile } from '@/data/store';
import { isAdmin } from '@/lib/auth';
import { sanitize } from '@/lib/validate';
import { publicProfile } from '@/lib/profileUtils';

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
  const clean = sanitize(await req.json().catch(() => null));
  if (typeof clean === 'string') return NextResponse.json({ error: clean }, { status: 400 });
  const updated = { ...clean, profileId: id, secure: existing.secure, demo: existing.demo }; // keep passcode, face and flags
  await saveProfile(updated);
  return NextResponse.json(publicProfile(updated));
}

export async function DELETE(_: Request, { params }: Ctx) {
  if (!(await isAdmin())) return deny();
  return (await deleteProfile((await params).id)) ? NextResponse.json({ ok: true }) : missing();
}
