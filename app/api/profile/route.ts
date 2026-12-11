// app/api/profile/route.ts
import { NextResponse } from 'next/server';
import { getProfile } from '@/data/store';
import { userUnlocked } from '@/lib/auth';
import { ID_PATTERN, publicProfile } from '@/lib/profileUtils';

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id')?.trim().toUpperCase();
  if (!id) return NextResponse.json({ error: 'Profile ID is required' }, { status: 400 });
  if (!ID_PATTERN.test(id)) return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 });
  const profile = await getProfile(id);
  if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
  if (profile.secure?.passHash && !(await userUnlocked(id))) {
    return NextResponse.json({ locked: true, error: 'Passcode required' }, { status: 401 });
  }
  return NextResponse.json(publicProfile(profile), { headers: { 'Cache-Control': 'no-store' } });
}
