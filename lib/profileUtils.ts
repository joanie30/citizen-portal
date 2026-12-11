// lib/profileUtils.ts
import { CitizenProfile } from '@/types';

// Never send the face template or passcode hash to the browser
export function publicProfile(p: CitizenProfile) {
  const { secure, ...rest } = p;
  return { ...rest, security: { hasPasscode: Boolean(secure?.passHash), hasFace: Boolean(secure?.face) } };
}

export const isDescriptor = (v: unknown): v is number[] =>
  Array.isArray(v) && v.length === 128 && v.every((x) => typeof x === 'number' && Number.isFinite(x));

export const faceDistance = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0));

export const ID_PATTERN = /^[A-Z0-9][A-Z0-9-]{5,19}$/;
