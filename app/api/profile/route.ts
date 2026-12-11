// app/api/profile/route.ts
import { NextResponse } from 'next/server';
import { getProfile } from '@/data/store';

const ID_PATTERN = /^US-\d{5}-[A-Z]$/;

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id')?.trim().toUpperCase();
  if (!id) return NextResponse.json({ error: 'Profile ID is required' }, { status: 400 });
  if (!ID_PATTERN.test(id)) return NextResponse.json({ error: 'Invalid ID format. Expected e.g. US-12345-A' }, { status: 400 });
  const profile = await getProfile(id);
  if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
  return NextResponse.json(profile, { headers: { 'Cache-Control': 'no-store' } });
}
