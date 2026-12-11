// data/store.ts - profile storage: Firestore (via Firebase Admin, server-only) with in-memory fallback
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { CitizenProfile } from '@/types';
import { mockDatabase } from './mockDatabase';

const COL = 'citizenProfiles';
const { FIREBASE_PROJECT_ID: projectId, FIREBASE_CLIENT_EMAIL: clientEmail, FIREBASE_PRIVATE_KEY: rawKey } = process.env;
const useFirestore = Boolean(projectId && clientEmail && rawKey);

const g = globalThis as unknown as { __profiles?: Record<string, CitizenProfile>; __fsSeed?: Promise<void>; __fs?: Firestore };

function db(): Firestore {
  if (g.__fs) return g.__fs;
  if (!getApps().length) {
    initializeApp({ credential: cert({ projectId, clientEmail, privateKey: rawKey!.replace(/\\n/g, '\n') }) });
  }
  g.__fs = getFirestore();
  g.__fs.settings({ ignoreUndefinedProperties: true });
  return g.__fs;
}

// Seed the demo profiles once if the collection is empty
function ensureSeed() {
  return (g.__fsSeed ??= (async () => {
    const col = db().collection(COL);
    if (!(await col.limit(1).get()).empty) return;
    const batch = db().batch();
    for (const p of Object.values(mockDatabase)) batch.set(col.doc(p.profileId), p);
    await batch.commit();
  })());
}

const mem = () => (g.__profiles ??= { ...mockDatabase });

export async function getProfile(id: string): Promise<CitizenProfile | undefined> {
  if (!useFirestore) return Object.prototype.hasOwnProperty.call(mem(), id) ? mem()[id] : undefined;
  await ensureSeed();
  const snap = await db().collection(COL).doc(id).get();
  return snap.exists ? (snap.data() as CitizenProfile) : undefined;
}

export async function listProfiles(): Promise<CitizenProfile[]> {
  if (!useFirestore) return Object.values(mem());
  await ensureSeed();
  return (await db().collection(COL).get()).docs.map((d) => d.data() as CitizenProfile);
}

export async function saveProfile(p: CitizenProfile): Promise<void> {
  if (!useFirestore) { mem()[p.profileId] = p; return; }
  await ensureSeed();
  await db().collection(COL).doc(p.profileId).set(p);
}

export async function deleteProfile(id: string): Promise<boolean> {
  if (!(await getProfile(id))) return false;
  if (!useFirestore) delete mem()[id];
  else await db().collection(COL).doc(id).delete();
  return true;
}
