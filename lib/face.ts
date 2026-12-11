/* eslint-disable @typescript-eslint/no-explicit-any */
// lib/face.ts - loads face-api (browser build + models) from the jsDelivr CDN at runtime
const BASE = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15';
let loading: Promise<any> | null = null;

export function loadFaceApi(): Promise<any> {
  return (loading ??= new Promise((resolve, reject) => {
    const fail = (e: unknown) => { loading = null; reject(e); };
    const init = async () => {
      const f = (window as any).faceapi;
      const url = `${BASE}/model`;
      await Promise.all([f.nets.tinyFaceDetector.loadFromUri(url), f.nets.faceLandmark68Net.loadFromUri(url), f.nets.faceRecognitionNet.loadFromUri(url)]);
      return f;
    };
    if ((window as any).faceapi) return void init().then(resolve, fail);
    const s = document.createElement('script');
    s.src = `${BASE}/dist/face-api.js`;
    s.onload = () => init().then(resolve, fail);
    s.onerror = () => fail(new Error('Could not load face detection. Check your internet connection.'));
    document.head.appendChild(s);
  }));
}

const dist = (a: any, b: any) => Math.hypot(a.x - b.x, a.y - b.y);
// Eye aspect ratio from the 68-point landmarks: drops sharply during a blink
export const eyeRatio = (p: any[]) => {
  const e = (i: number) => (dist(p[i + 1], p[i + 5]) + dist(p[i + 2], p[i + 4])) / (2 * dist(p[i], p[i + 3]));
  return (e(36) + e(42)) / 2;
};
// Head turn: nose position between the jaw edges (about 0.5 when facing the camera)
export const headTurn = (p: any[]) => (p[30].x - p[0].x) / (p[16].x - p[0].x);
