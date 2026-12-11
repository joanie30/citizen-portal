// components/FaceScan.tsx - automatic liveness check (blink, head turn, look straight), then photo + face template
'use client';

import { useEffect, useRef, useState } from 'react';
import { loadFaceApi } from '@/lib/face';
import { blendshape, brightness, headAngle, loadLandmarker } from '@/lib/vision';

type Step = 'blink' | 'turn' | 'straight';
const PROMPTS: Record<Step, string> = {
  blink: 'Blink once or twice',
  turn: 'Turn your head slowly to one side',
  straight: 'Now look straight at the camera and stay still',
};
const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

export type FaceResult = { descriptor: number[]; photo: string };

export default function FaceScan({ onComplete, onGiveUp }: { onComplete: (r: FaceResult) => void; onGiveUp?: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const callback = useRef(onComplete);
  const [status, setStatus] = useState('Starting camera…');
  const [debug, setDebug] = useState('');
  const [steps, setSteps] = useState<Step[]>([]);
  const [done, setDone] = useState(0);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => { callback.current = onComplete; });

  useEffect(() => {
    let stop = false, raf = 0;
    let stream: MediaStream | undefined;
    const order: Step[] = Math.random() < 0.5 ? ['blink', 'turn', 'straight'] : ['turn', 'blink', 'straight'];
    setSteps(order); setDone(0); setError(''); setStatus('Starting camera…'); setDebug('');

    (async () => {
      try {
        // 1) show the camera straight away
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
        stream = s;
        if (stop) { s.getTracks().forEach((t) => t.stop()); return; }
        const v = videoRef.current!;
        v.srcObject = s;
        await v.play().catch(() => {});

        // 2) load face tracking (MediaPipe) and, in the background, the face-template model
        setStatus('Loading face tracking… this can take a few seconds the first time');
        const lm = await loadLandmarker();
        const faceApi = loadFaceApi();
        faceApi.catch(() => {});
        if (stop) return;

        const finishWith = (msg: string) => { stop = true; s.getTracks().forEach((t) => t.stop()); setError(msg); };
        const calib: number[] = [];
        let baseYaw = 0, calibrated = false, i = 0, t0 = Date.now(), hold = 0, blinkClosed = false, lastT = -1, busy = false;
        setStatus('Look straight at the camera and hold still…');

        const capture = async () => {
          busy = true;
          try {
            setStatus('Hold still…');
            const f = await faceApi;
            const opts = new f.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
            const full = await f.detectSingleFace(v, opts).withFaceLandmarks().withFaceDescriptor();
            if (stop) return;
            if (!full) { hold = 0; return; }
            if (brightness(v) < 55) { hold = 0; setStatus('It is too dark. Face a light or window.'); return; }
            const b = full.detection.box, side = Math.max(b.width, b.height) * 1.6;
            const c = document.createElement('canvas');
            c.width = c.height = 256;
            c.getContext('2d')!.drawImage(v, b.x + b.width / 2 - side / 2, b.y + b.height / 2 - side / 2, side, side, 0, 0, 256, 256);
            stop = true;
            s.getTracks().forEach((t) => t.stop());
            setDone(3); setStatus('Verified ✓');
            callback.current({ descriptor: Array.from(full.descriptor as Float32Array), photo: c.toDataURL('image/jpeg', 0.85) });
          } catch (e) {
            finishWith(e instanceof Error ? e.message : 'Face scan failed.');
          } finally { busy = false; }
        };

        const loop = () => {
          if (stop) return;
          raf = requestAnimationFrame(loop);
          if (busy || v.readyState < 2 || v.currentTime === lastT) return;
          lastT = v.currentTime;

          const r = lm.detectForVideo(v, performance.now());
          const faces = r.faceLandmarks?.length ?? 0;
          if (faces > 1) { setStatus('Only one person should be in the frame'); return; }
          if (faces === 0) {
            setStatus('Move closer and keep your face in the circle'); setDebug('no face found');
          } else {
            const L = r.faceLandmarks[0] as { x: number; y: number }[];
            const xs = L.map((p) => p.x);
            if (Math.max(...xs) - Math.min(...xs) < 0.2) { setStatus('Move a little closer'); return; }
            const blink = (blendshape(r, 'eyeBlinkLeft') + blendshape(r, 'eyeBlinkRight')) / 2;
            const jaw = blendshape(r, 'jawOpen');
            const yaw = headAngle(r);
            setDebug(`blink ${blink.toFixed(2)} · turn ${(yaw - baseYaw).toFixed(0)}°`);

            if (!calibrated) {
              calib.push(yaw);
              if (calib.length >= 8) { baseYaw = median(calib); calibrated = true; t0 = Date.now(); setStatus(PROMPTS[order[0]]); }
            } else {
              const step = order[i], off = Math.abs(yaw - baseYaw);
              if (step === 'blink') {
                if (blink > 0.5) blinkClosed = true;
                if (blinkClosed && blink < 0.25) { i++; setDone(i); blinkClosed = false; hold = 0; t0 = Date.now(); setStatus(PROMPTS[order[i]]); }
              } else if (step === 'turn') {
                hold = off > 18 ? hold + 1 : 0;
                if (hold >= 3) { i++; setDone(i); hold = 0; t0 = Date.now(); setStatus(PROMPTS[order[i]]); }
              } else {
                hold = off < 7 && blink < 0.25 && jaw < 0.2 ? hold + 1 : 0;
                if (hold >= 10) void capture();
              }
            }
          }
          if (Date.now() - t0 > 30000) finishWith('The liveness check timed out. Please try again.');
        };
        raf = requestAnimationFrame(loop);
      } catch (e) {
        const denied = e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'NotFoundError');
        setError(e instanceof DOMException && e.name === 'NotReadableError' ? 'The camera is being used by another app or tab. Close it and try again.' : denied ? 'Camera access was blocked or no camera was found. Allow camera access and try again.' : e instanceof Error ? e.message : 'Face scan failed.');
      }
    })();

    return () => { stop = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, [attempt]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative h-64 w-64 overflow-hidden rounded-full bg-black ring-4 ring-cyan-400/40">
        <video ref={videoRef} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
      </div>
      <div className="flex gap-2">
        {steps.map((s, i) => <span key={s} className={`h-2 w-10 rounded-full transition ${i < done ? 'bg-emerald-400' : 'bg-white/15'}`} />)}
      </div>
      {error ? (
        <>
          <p className="max-w-xs text-center text-sm text-rose-300">{error}</p>
          <button type="button" onClick={() => setAttempt((a) => a + 1)} className="rounded-xl bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/20">Try again</button>
          {attempt >= 1 && onGiveUp && <button type="button" onClick={onGiveUp} className="text-sm text-cyan-300 hover:underline">Still not working? Ask the admin for help</button>}
        </>
      ) : (
        <>
          <p aria-live="polite" className="text-center text-sm text-slate-300">{status}</p>
          <p className="text-[10px] text-slate-600">{debug}</p>
        </>
      )}
    </div>
  );
}
