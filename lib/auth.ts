// lib/auth.ts - server-side admin session (HttpOnly signed cookie)
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import type { NextResponse } from 'next/server';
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

// ---- citizen (non-admin) passcodes, tokens and rate limiting ----
export const USER_COOKIE = 'ncsp_user';
const USER_MAX_AGE = 60 * 60 * 8;

export function hashPass(p: string) {
  const passSalt = randomBytes(16).toString('hex');
  return { passSalt, passHash: scryptSync(p, passSalt, 32).toString('hex') };
}
export function passMatches(p: string, salt: string, hash: string) {
  const a = scryptSync(p, salt, 32), b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}
export function signToken(kind: string, id: string, ttlMs: number) {
  const body = `${kind}|${id}|${Date.now() + ttlMs}`;
  return `${Buffer.from(body).toString('base64url')}.${hmac(body)}`;
}
export function readToken(kind: string, token?: string): string | undefined {
  if (!token || !SECRET) return undefined;
  const [b64, sig] = token.split('.');
  if (!b64 || !sig) return undefined;
  const body = Buffer.from(b64, 'base64url').toString();
  const good = Buffer.from(hmac(body)), got = Buffer.from(sig);
  if (good.length !== got.length || !timingSafeEqual(good, got)) return undefined;
  const [k, id, exp] = body.split('|');
  return k === kind && Number(exp) > Date.now() ? id : undefined;
}
export async function userUnlocked(id: string) {
  return readToken('user', (await cookies()).get(USER_COOKIE)?.value) === id;
}
export function setUserCookie(res: NextResponse, id: string) {
  res.cookies.set(USER_COOKIE, signToken('user', id, USER_MAX_AGE * 1000), { httpOnly: true, sameSite: 'strict', secure: isProd, path: '/', maxAge: USER_MAX_AGE });
}

const hits = new Map<string, number[]>();
export function rateLimited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now); hits.set(key, arr);
  return false;
}
export const ipOf = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
