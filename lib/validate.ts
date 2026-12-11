// lib/validate.ts - server-side validation/sanitizing of admin input
import { CitizenProfile } from '@/types';

const o = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});
const arr = (v: unknown) => (Array.isArray(v) ? v.slice(0, 20) : []);
const s = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const n = (v: unknown, min: number, max: number) => { const x = Number(v); return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : min; };
const d = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(s(v)) ? s(v) : '');
const pick = <T extends string>(v: unknown, opts: readonly T[], def: T): T => (opts.includes(v as T) ? (v as T) : def);

export function sanitize(raw: unknown): Omit<CitizenProfile, 'profileId'> | string {
  const b = o(raw), p = o(b.personal), og = o(b.origin), f = o(b.financial), pr = o(b.property), l = o(b.legal), a = o(b.assets), tx = o(b.tax), fam = o(b.family);
  if (!s(p.fullName)) return 'Full name is required';
  if (!d(p.dateOfBirth)) return 'A valid date of birth is required';
  const photo = typeof b.photo === 'string' && b.photo.startsWith('data:image/') && b.photo.length < 400_000 ? b.photo : undefined;
  const marital = pick(p.maritalStatus, ['Single', 'Married', 'Divorced', 'Widowed'] as const, 'Single');
  const bornInUSA = og.bornInUSA === true;

  return {
    photo,
    personal: {
      fullName: s(p.fullName, 100), dateOfBirth: d(p.dateOfBirth), currentAddress: s(p.currentAddress),
      idStatus: pick(p.idStatus, ['Active', 'Expired', 'Pending Renewal'] as const, 'Active'), idExpirationDate: d(p.idExpirationDate),
      maritalStatus: marital, spouseName: marital === 'Married' ? s(p.spouseName, 100) || undefined : undefined,
    },
    origin: { bornInUSA, placeOfBirth: s(og.placeOfBirth), arrivalDate: bornInUSA ? undefined : d(og.arrivalDate) || undefined, arrivalReason: bornInUSA ? undefined : s(og.arrivalReason, 40) || undefined },
    family: { children: arr(fam.children).map(o).filter((c) => s(c.name)).map((c) => ({ name: s(c.name, 100), dateOfBirth: d(c.dateOfBirth) })) },
    financial: { totalLiquidBalance: n(f.totalLiquidBalance, 0, 1e12), creditScore: n(f.creditScore, 300, 850), activeLiabilities: n(f.activeLiabilities, 0, 1e12) },
    property: { realEstateCount: Math.round(n(pr.realEstateCount, 0, 1000)), estimatedTotalPropertyValue: n(pr.estimatedTotalPropertyValue, 0, 1e12), primaryResidence: s(pr.primaryResidence) },
    assets: {
      vehicles: arr(a.vehicles).map(o).filter((v) => s(v.plateNumber)).map((v) => ({
        make: s(v.make, 50), model: s(v.model, 50), year: Math.round(n(v.year, 1900, 2100)), plateNumber: s(v.plateNumber, 20),
        registrationStatus: pick(v.registrationStatus, ['Valid', 'Expired', 'Suspended'] as const, 'Valid'),
      })),
      firearms: arr(a.firearms).map(o).filter((x) => s(x.registrationId)).map((x) => ({ type: s(x.type, 40), make: s(x.make, 50), caliber: s(x.caliber, 20), registrationId: s(x.registrationId, 30) })),
    },
    tax: { totalAssessed: n(tx.totalAssessed, 0, 1e12), totalPaid: n(tx.totalPaid, 0, 1e12), dueDate: d(tx.dueDate) },
    legal: {
      visaStatus: pick(l.visaStatus, ['Citizen', 'Permanent Resident', 'Visa Holder', 'None'] as const, 'Citizen'),
      convictions: arr(l.convictions).map(o).filter((c) => s(c.offense)).map((c) => ({
        offense: s(c.offense, 100), date: d(c.date), severity: pick(c.severity, ['Misdemeanor', 'Felony', 'Infraction'] as const, 'Infraction'),
        status: pick(c.status, ['Active', 'Served', 'Expunged'] as const, 'Active'),
      })),
    },
  };
}
