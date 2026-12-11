/* eslint-disable @typescript-eslint/no-explicit-any */
// lib/vision.ts - Google MediaPipe Face Landmarker (free, loaded from CDN) for liveness tracking
const BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
let landmarker: Promise<any> | null = null;

// Loaded through a module script so the bundler never has to touch the CDN import
function loadModule(): Promise<any> {
  const w = window as any;
  if (w.__mpVision) return Promise.resolve(w.__mpVision);
  return new Promise((resolve, reject) => {
    const cb = '__mpReady' + Math.random().toString(36).slice(2);
    const timer = setTimeout(() => reject(new Error('Face tracking took too long to load. Check your internet connection.')), 30000);
    w[cb] = (m: any) => { clearTimeout(timer); w.__mpVision = m; delete w[cb]; resolve(m); };
    const s = document.createElement('script');
    s.type = 'module';
    s.textContent = `import * as m from '${BASE}/vision_bundle.mjs'; window['${cb}'](m);`;
    s.onerror = () => { clearTimeout(timer); reject(new Error('Could not load face tracking.')); };
    document.head.appendChild(s);
  });
}

export function loadLandmarker(): Promise<any> {
  return (landmarker ??= (async () => {
    const m = await loadModule();
    const files = await m.FilesetResolver.forVisionTasks(`${BASE}/wasm`);
    const make = (delegate: 'GPU' | 'CPU') => m.FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL, delegate },
      runningMode: 'VIDEO', numFaces: 2, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true,
    });
    try { return await make('GPU'); } catch { return await make('CPU'); }
  })().catch((e) => { landmarker = null; throw e; }));
}

export const blendshape = (r: any, name: string): number =>
  r.faceBlendshapes?.[0]?.categories?.find((c: any) => c.categoryName === name)?.score ?? 0;

// Head yaw in degrees (0 = facing the camera). Uses the 3D pose matrix, or nose position as a fallback.
export function headAngle(r: any): number {
  const d = r.facialTransformationMatrixes?.[0]?.data;
  if (d) return (Math.atan2(d[8], d[0]) * 180) / Math.PI;
  const L = r.faceLandmarks[0];
  return ((L[1].x - L[234].x) / (L[454].x - L[234].x) - 0.5) * 100;
}

export function brightness(v: HTMLVideoElement): number {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(v, 0, 0, 32, 32);
  const d = ctx.getImageData(0, 0, 32, 32).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  return sum / (d.length / 4);
}
