// app/api/admin/profiles/route.ts
import { NextResponse } from 'next/server';
import { getProfile, listProfiles, saveProfile } from '@/data/store';
import { isAdmin } from '@/lib/auth';
import { sanitize } from '@/lib/validate';
import { ID_PATTERN } from '@/lib/profileUtils';
import { CitizenProfile } from '@/types';

const deny = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

async function newId() {
  for (;;) {
    const id = `US-${Math.floor(10000 + Math.random() * 90000)}-${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`;
    if (!(await getProfile(id))) return id;
  }
}

export async function GET() {
  if (!(await isAdmin())) return deny();
  const all = (await listProfiles()).filter((p) => !p.demo);
  return NextResponse.json(all.map(({ profileId, personal, photo, legal, secure }) => ({
    profileId, fullName: personal.fullName, idStatus: personal.idStatus, visaStatus: legal.visaStatus, photo,
    hasPasscode: Boolean(secure?.passHash), hasFace: Boolean(secure?.face), resetRequested: Boolean(secure?.resetRequestedAt),
  })));
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return deny();
  const body = (await req.json().catch(() => null)) as { profileId?: unknown } | null;
  const clean = sanitize(body);
  if (typeof clean === 'string') return NextResponse.json({ error: clean }, { status: 400 });
  const wanted = typeof body?.profileId === 'string' ? body.profileId.trim().toUpperCase() : '';
  if (wanted && !ID_PATTERN.test(wanted)) return NextResponse.json({ error: 'ID number must be 6 to 20 letters, digits or dashes' }, { status: 400 });
  if (wanted && (await getProfile(wanted))) return NextResponse.json({ error: 'That ID number is already used' }, { status: 409 });
  const profile: CitizenProfile = { ...clean, profileId: wanted || (await newId()) };
  await saveProfile(profile);
  return NextResponse.json(profile, { status: 201 });
}
