// app/api/admin/requests/route.ts - admin reviews pending change requests
import { NextResponse } from 'next/server';
import { getProfile, listProfiles, saveProfile } from '@/data/store';
import { isAdmin } from '@/lib/auth';
import { FIELDS, FieldKey, validValue } from '@/lib/changes';

const deny = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

export async function GET() {
  if (!(await isAdmin())) return deny();
  const out = (await listProfiles()).flatMap((p) =>
    (p.changeRequests ?? []).filter((r) => r.status === 'pending').map((request) => ({ profileId: p.profileId, fullName: p.personal.fullName, request })));
  return NextResponse.json(out.sort((a, b) => a.request.createdAt - b.request.createdAt));
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return deny();
  const b = (await req.json().catch(() => ({}))) as { profileId?: string; requestId?: string; decision?: string };
  const p = await getProfile(String(b.profileId ?? ''));
  const r = p?.changeRequests?.find((x) => x.id === b.requestId);
  if (!p || !r || r.status !== 'pending') return NextResponse.json({ error: 'Request not found' }, { status: 404 });
  if (b.decision !== 'approve' && b.decision !== 'reject') return NextResponse.json({ error: 'Invalid decision' }, { status: 400 });

  let next = p;
  if (b.decision === 'approve') {
    if (!validValue(r.field, r.newValue)) return NextResponse.json({ error: 'The requested value is no longer valid' }, { status: 400 });
    next = FIELDS[r.field as FieldKey].set(p, r.newValue);
  }
  const requests = (p.changeRequests ?? []).map((x) => (x.id === r.id ? { ...x, status: b.decision === 'approve' ? 'approved' as const : 'rejected' as const, decidedAt: Date.now() } : x));
  await saveProfile({ ...next, changeRequests: requests });
  return NextResponse.json({ ok: true });
}
