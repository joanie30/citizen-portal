// lib/auth.ts - server-side admin session (HttpOnly signed cookie)
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

export const COOKIE = 'ncsp_admin';
export const MAX_AGE = 60 * 60 * 8; // 8 hours
const isProd = process.env.NODE_ENV === 'production';
const SECRET = process.env.ADMIN_SECRET ?? (isProd ? '' : 'dev-only-secret');
const PASS = process.env.ADMIN_PASSCODE ?? (isProd ? '' : 'demo-admin'); // dev fallback only

const hmac = (v: string) => createHmac('sha256', SECRET).update(v).digest('hex');
const sha = (v: string) => createHash('sha256').update(v).digest();

export function passcodeOk(input: string) {
  if (!PASS || !SECRET) return false; // production requires env vars
  return timingSafeEqual(sha(input), sha(PASS));
}

export function makeToken() {
  const exp = String(Date.now() + MAX_AGE * 1000);
  return `${exp}.${hmac(exp)}`;
}

function verify(token?: string) {
  if (!token || !SECRET) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = Buffer.from(hmac(exp));
  const got = Buffer.from(sig);
  return good.length === got.length && timingSafeEqual(good, got);
}

export async function isAdmin() {
  return verify((await cookies()).get(COOKIE)?.value);
}

// simple brute-force limiter: 5 failures => 10 minute lock per client
const fails = new Map<string, { n: number; until: number }>();
export function locked(ip: string) { return (fails.get(ip)?.until ?? 0) > Date.now(); }
export function recordFail(ip: string) {
  const r = fails.get(ip) ?? { n: 0, until: 0 };
  r.n += 1;
  if (r.n >= 5) { r.until = Date.now() + 10 * 60_000; r.n = 0; }
  fails.set(ip, r);
}
export function clearFails(ip: string) { fails.delete(ip); }
