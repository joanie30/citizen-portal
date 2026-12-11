// components/FaceScan.tsx - automatic liveness check (blink + head turn + look straight), then capture
'use client';

import { useEffect, useRef, useState } from 'react';
import { eyeRatio, headTurn, loadFaceApi } from '@/lib/face';

type Step = 'blink' | 'turn' | 'straight';
const PROMPTS: Record<Step, string> = {
  blink: 'Blink slowly',
  turn: 'Turn your head slowly to one side',
  straight: 'Now look straight at the camera',
};

export type FaceResult = { descriptor: number[]; photo: string };

export default function FaceScan({ onComplete }: { onComplete: (r: FaceResult) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const callback = useRef(onComplete);
  const [status, setStatus] = useState('Starting camera…');
  const [steps, setSteps] = useState<Step[]>([]);
  const [done, setDone] = useState(0);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => { callback.current = onComplete; });

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stream: MediaStream | undefined;
    const order: Step[] = Math.random() < 0.5 ? ['blink', 'turn', 'straight'] : ['turn', 'blink', 'straight'];
    setSteps(order); setDone(0); setError(''); setStatus('Starting camera…');

    (async () => {
      try {
        const [f, s] = await Promise.all([
          loadFaceApi(),
          navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false }),
        ]);
        stream = s;
        if (stop) { s.getTracks().forEach((t) => t.stop()); return; }
        const v = videoRef.current!;
        v.srcObject = s;
        await v.play();
        const opts = new f.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
        let i = 0, t0 = Date.now(), hold = 0, openSeen = false, closedSeen = false;
        setStatus(PROMPTS[order[0]]);

        const tick = async () => {
          if (stop) return;
          const det = await f.detectSingleFace(v, opts).withFaceLandmarks();
          if (stop) return;
          if (!det || det.detection.box.width < v.videoWidth * 0.25) {
            setStatus('Move closer and keep your face in the circle');
          } else {
            const p = det.landmarks.positions, eye = eyeRatio(p), turn = headTurn(p), step = order[i];
            let ok = false;
            if (step === 'blink') {
              if (eye > 0.27) openSeen = true;
              if (openSeen && eye < 0.2) closedSeen = true;
              ok = closedSeen && eye > 0.25;
            } else if (step === 'turn') {
              hold = turn < 0.33 || turn > 0.67 ? hold + 1 : 0;
              ok = hold >= 2;
            } else {
              hold = turn > 0.43 && turn < 0.57 && eye > 0.24 ? hold + 1 : 0;
              ok = hold >= 6;
            }
            if (ok && step === 'straight') {
              const full = await f.detectSingleFace(v, opts).withFaceLandmarks().withFaceDescriptor();
              if (full) {
                const b = full.detection.box, side = Math.max(b.width, b.height) * 1.6;
                const c = document.createElement('canvas');
                c.width = c.height = 256;
                c.getContext('2d')!.drawImage(v, b.x + b.width / 2 - side / 2, b.y + b.height / 2 - side / 2, side, side, 0, 0, 256, 256);
                stop = true;
                s.getTracks().forEach((t) => t.stop());
                setDone(3); setStatus('Verified ✓');
                callback.current({ descriptor: Array.from(full.descriptor as Float32Array), photo: c.toDataURL('image/jpeg', 0.85) });
                return;
              }
            } else if (ok) {
              i++; setDone(i); hold = 0; openSeen = closedSeen = false; t0 = Date.now(); setStatus(PROMPTS[order[i]]);
            }
          }
          if (Date.now() - t0 > 20000) { setError('The liveness check timed out. Please try again.'); s.getTracks().forEach((t) => t.stop()); return; }
          timer = setTimeout(tick, 100);
        };
        tick();
      } catch (e) {
        const denied = e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'NotFoundError');
        setError(denied ? 'Camera access was blocked or no camera was found. Allow camera access and try again.' : e instanceof Error ? e.message : 'Face scan failed.');
      }
    })();

    return () => { stop = true; if (timer) clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, [attempt]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative h-64 w-64 overflow-hidden rounded-full bg-black ring-4 ring-cyan-400/40">
        <video ref={videoRef} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
      </div>
      <div className="flex gap-2">
        {steps.map((s, i) => <span key={s} className={`h-2 w-10 rounded-full transition ${i < done ? 'bg-emerald-400' : 'bg-white/15'}`} />)}
      </div>
      {error ? (
        <>
          <p className="max-w-xs text-center text-sm text-rose-300">{error}</p>
          <button type="button" onClick={() => setAttempt((a) => a + 1)} className="rounded-xl bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/20">Try again</button>
        </>
      ) : (
        <p aria-live="polite" className="text-center text-sm text-slate-300">{status}</p>
      )}
    </div>
  );
}
