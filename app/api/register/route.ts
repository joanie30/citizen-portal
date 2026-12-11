// app/api/register/route.ts - self-registration with face template and optional passcode
import { NextResponse } from 'next/server';
import { getProfile, saveProfile } from '@/data/store';
import { hashPass, ipOf, rateLimited, setUserCookie } from '@/lib/auth';
import { ID_PATTERN, isDescriptor } from '@/lib/profileUtils';
import { CitizenProfile } from '@/types';

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (rateLimited(`register:${ipOf(req)}`, 10, 60 * 60_000)) return fail('Too many registrations. Try again later.', 429);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const id = String(b.id ?? '').trim().toUpperCase();
  const name = typeof b.fullName === 'string' ? b.fullName.trim().slice(0, 100) : '';
  const dob = typeof b.dateOfBirth === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.dateOfBirth) ? b.dateOfBirth : '';
  const email = typeof b.email === 'string' && /^\S+@\S+\.\S+$/.test(b.email.trim()) ? b.email.trim().slice(0, 100) : '';
  const phone = typeof b.phone === 'string' ? b.phone.trim().slice(0, 30) : '';
  const pc = typeof b.passcode === 'string' ? b.passcode : '';
  const photo = typeof b.photo === 'string' && b.photo.startsWith('data:image/') && b.photo.length < 400_000 ? b.photo : undefined;

  if (!ID_PATTERN.test(id)) return fail('ID number must be 6 to 20 letters, digits or dashes');
  if (!name || !dob) return fail('Full name and date of birth are required');
  if (!isDescriptor(b.descriptor) || !photo) return fail('Face scan is required');
  if (pc && (pc.length < 4 || pc.length > 64)) return fail('Passcode must be 4 to 64 characters');
  if (await getProfile(id)) return fail('This ID number is already registered', 409);

  const profile: CitizenProfile = {
    profileId: id, photo,
    personal: { fullName: name, dateOfBirth: dob, currentAddress: '', idStatus: 'Active', idExpirationDate: '', maritalStatus: 'Single' },
    origin: { bornInUSA: true, placeOfBirth: '' },
    family: { children: [] },
    financial: { totalLiquidBalance: 0, creditScore: 300, activeLiabilities: 0 },
    property: { realEstateCount: 0, estimatedTotalPropertyValue: 0, primaryResidence: '' },
    assets: { vehicles: [], firearms: [] },
    legal: { visaStatus: 'None', convictions: [] },
    tax: { totalAssessed: 0, totalPaid: 0, dueDate: '' },
    employment: { position: '', companyName: '', isExecutive: false },
    bank: [],
    contact: { phone, email, emergencyName: '', emergencyPhone: '' },
    secure: { face: b.descriptor, ...(pc ? hashPass(pc) : {}) },
  };
  await saveProfile(profile);
  const res = NextResponse.json({ ok: true, profileId: id }, { status: 201 });
  if (pc) setUserCookie(res, id);
  return res;
}
