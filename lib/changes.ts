// lib/changes.ts - the details a citizen may ask to change (shared by browser and server)
import { CitizenProfile } from '@/types';

export type FieldKey = 'fullName' | 'dateOfBirth' | 'currentAddress' | 'maritalStatus' | 'spouseName' | 'placeOfBirth' | 'position' | 'companyName' | 'phone' | 'email';

type Def = {
  label: string; type: 'text' | 'date' | 'select'; options?: string[];
  get: (p: CitizenProfile) => string; set: (p: CitizenProfile, v: string) => CitizenProfile;
};

const ct = (p: CitizenProfile) => p.contact ?? { phone: '', email: '', emergencyName: '', emergencyPhone: '' };
const emp = (p: CitizenProfile) => p.employment ?? { position: '', companyName: '', isExecutive: false };

export const FIELDS: Record<FieldKey, Def> = {
  fullName: { label: 'Full name', type: 'text', get: (p) => p.personal.fullName, set: (p, v) => ({ ...p, personal: { ...p.personal, fullName: v } }) },
  dateOfBirth: { label: 'Date of birth', type: 'date', get: (p) => p.personal.dateOfBirth, set: (p, v) => ({ ...p, personal: { ...p.personal, dateOfBirth: v } }) },
  currentAddress: { label: 'Address', type: 'text', get: (p) => p.personal.currentAddress, set: (p, v) => ({ ...p, personal: { ...p.personal, currentAddress: v } }) },
  maritalStatus: {
    label: 'Marital status', type: 'select', options: ['Single', 'Married', 'Divorced', 'Widowed'],
    get: (p) => p.personal.maritalStatus, set: (p, v) => ({ ...p, personal: { ...p.personal, maritalStatus: v as CitizenProfile['personal']['maritalStatus'] } }),
  },
  spouseName: { label: 'Spouse name', type: 'text', get: (p) => p.personal.spouseName ?? '', set: (p, v) => ({ ...p, personal: { ...p.personal, spouseName: v } }) },
  placeOfBirth: { label: 'Place of birth', type: 'text', get: (p) => p.origin.placeOfBirth, set: (p, v) => ({ ...p, origin: { ...p.origin, placeOfBirth: v } }) },
  position: { label: 'Job position', type: 'text', get: (p) => emp(p).position, set: (p, v) => ({ ...p, employment: { ...emp(p), position: v } }) },
  phone: { label: 'Phone', type: 'text', get: (p) => ct(p).phone, set: (p, v) => ({ ...p, contact: { ...ct(p), phone: v } }) },
  email: { label: 'Email', type: 'text', get: (p) => ct(p).email, set: (p, v) => ({ ...p, contact: { ...ct(p), email: v } }) },
  companyName: { label: 'Company name', type: 'text', get: (p) => emp(p).companyName, set: (p, v) => ({ ...p, employment: { ...emp(p), companyName: v } }) },
};

export const FIELD_KEYS = Object.keys(FIELDS) as FieldKey[];

export function validValue(field: string, v: unknown): v is string {
  if (!(field in FIELDS) || typeof v !== 'string') return false;
  const t = v.trim(), def = FIELDS[field as FieldKey];
  if (!t || t.length > 100) return false;
  if (field === 'email') return /^\S+@\S+\.\S+$/.test(t);
  if (def.type === 'date') return /^\d{4}-\d{2}-\d{2}$/.test(t);
  if (def.type === 'select') return Boolean(def.options?.includes(t));
  return true;
}
