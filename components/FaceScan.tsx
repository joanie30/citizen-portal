// components/FaceScan.tsx - downloads everything first, then opens the camera: one challenge, look straight, capture
'use client';

import { useEffect, useRef, useState } from 'react';
import { loadFaceApi } from '@/lib/face';
import { useT } from './I18nProvider';
import { blendshape, brightness, headAngle, loadLandmarker } from '@/lib/vision';

type Step = 'blink' | 'turn' | 'straight';
type Kind = 'load' | 'camera' | 'busy' | 'timeout' | 'other';
type Phase = 'loading' | 'camera' | 'live';

const PROMPTS: Record<Step, string> = {
  blink: 'Blink once or twice',
  turn: 'Turn your head slowly to one side',
  straight: 'Now look straight at the camera and stay still',
};

const FAILS: Record<Kind, { title: string; tips: string[] }> = {
  load: { title: 'Could not prepare the scan', tips: ['Check your internet connection.', 'Turn off any VPN or ad blocker for this site.', 'Use an up-to-date Chrome, Edge or Safari.'] },
  camera: { title: 'Camera not available', tips: ['Allow camera access: click the lock icon next to the address bar.', 'Make sure a camera is connected and not blocked in your system privacy settings.'] },
  busy: { title: 'Camera is in use', tips: ['Close other apps or tabs using the camera, such as Zoom, Teams or another browser.'] },
  timeout: { title: 'We could not verify your face', tips: ['Face a window or lamp so your face is evenly lit.', 'Keep your whole face inside the circle, about an arm\'s length away.', 'Remove glasses or a hat, and make sure only you are in view.', 'Move slowly and clearly.'] },
  other: { title: 'Something went wrong', tips: ['Refresh the page and try again.', 'Try another browser or device.'] },
};

const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

export type FaceResult = { descriptor: number[]; photo: string };

export default function FaceScan({ onComplete, onGiveUp }: { onComplete: (r: FaceResult) => void; onGiveUp?: () => void }) {
  const { t } = useT();
  const videoRef = useRef<HTMLVideoElement>(null);
  const callback = useRef(onComplete);
  const [phase, setPhase] = useState<Phase>('loading');
  const [loaded, setLoaded] = useState({ tracker: false, template: false });
  const [status, setStatus] = useState('');
  const [debug, setDebug] = useState('');
  const [steps, setSteps] = useState<Step[]>([]);
  const [done, setDone] = useState(0);
  const [fail, setFail] = useState<Kind | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [showDebug] = useState(() => typeof window !== 'undefined' && window.location.search.includes('debug'));

  useEffect(() => { callback.current = onComplete; });

  useEffect(() => {
    let stop = false, raf = 0;
    let stream: MediaStream | undefined;
    const order: Step[] = [Math.random() < 0.5 ? 'blink' : 'turn', 'straight'];
    setSteps(order); setDone(0); setFail(null); setPhase('loading'); setLoaded({ tracker: false, template: false }); setDebug('');

    const abort = (kind: Kind) => {
      if (stop) return;
      stop = true; cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      setFail(kind);
    };

    (async () => {
      let stage: 'load' | 'camera' | 'run' = 'load';
      try {
        // 1) download and prepare everything BEFORE the camera opens
        const tracker = loadLandmarker().then((x) => { if (!stop) setLoaded((l) => ({ ...l, tracker: true })); return x; });
        const template = loadFaceApi().then((x) => { if (!stop) setLoaded((l) => ({ ...l, template: true })); return x; });
        const [lm, f] = await Promise.race([
          Promise.all([tracker, template]),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 45000)),
        ]);
        if (stop) return;

        // 2) open the camera
        stage = 'camera'; setPhase('camera');
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
        stream = s;
        if (stop) { s.getTracks().forEach((t) => t.stop()); return; }
        const v = videoRef.current!;
        v.srcObject = s;
        await v.play().catch(() => {});

        // 3) run the scan
        stage = 'run'; setPhase('live'); setStatus('Look straight at the camera and hold still…');
        const opts = new f.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
        const calib: number[] = [];
        let baseYaw = 0, calibrated = false, i = 0, t0 = Date.now(), hold = 0, blinkClosed = false, lastT = -1, busy = false;

        const capture = async () => {
          busy = true;
          try {
            setStatus('Hold still…');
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
            setDone(order.length); setStatus('Verified ✓');
            callback.current({ descriptor: Array.from(full.descriptor as Float32Array), photo: c.toDataURL('image/jpeg', 0.85) });
          } catch { abort('other'); } finally { busy = false; }
        };

        const next = () => { i++; setDone(i); hold = 0; t0 = Date.now(); setStatus(PROMPTS[order[i]]); };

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
            const xs = (r.faceLandmarks[0] as { x: number }[]).map((p) => p.x);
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
                if (blinkClosed && blink < 0.25) next();
              } else if (step === 'turn') {
                hold = off > 18 ? hold + 1 : 0;
                if (hold >= 3) next();
              } else {
                hold = off < 7 && blink < 0.25 && jaw < 0.2 ? hold + 1 : 0;
                if (hold >= 10) void capture();
              }
            }
          }
          if (Date.now() - t0 > 30000) abort('timeout');
        };
        raf = requestAnimationFrame(loop);
      } catch (e) {
        const name = e instanceof DOMException ? e.name : '';
        abort(stage === 'load' ? 'load' : name === 'NotReadableError' ? 'busy' : stage === 'camera' ? 'camera' : 'other');
      }
    })();

    return () => { stop = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, [attempt]);

  const info = fail ? FAILS[fail] : null;
  const item = (ok: boolean, text: string) => <li className={ok ? 'text-emerald-300' : 'text-slate-500'}>{ok ? '✓' : '…'} {text}</li>;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative h-64 w-64 overflow-hidden rounded-full bg-black ring-4 ring-cyan-400/40">
        <video ref={videoRef} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
        {phase !== 'live' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0b0d1a]">
            <span className="h-9 w-9 animate-spin rounded-full border-2 border-white/20 border-t-cyan-400" />
          </div>
        )}
      </div>

      {phase === 'loading' && (
        <div className="text-center text-sm">
          <p className="text-slate-300">{t('Preparing the face scan…')}</p>
          <ul className="mt-2 space-y-1 text-xs">{item(loaded.tracker, t('Face tracking'))}{item(loaded.template, t('Face recognition'))}</ul>
        </div>
      )}
      {phase === 'camera' && <p className="text-sm text-slate-300">{t('Allow camera access to continue…')}</p>}
      {phase === 'live' && (
        <>
          <div className="flex gap-2">
            {steps.map((s, i) => <span key={s} className={`h-2 w-12 rounded-full transition ${i < done ? 'bg-emerald-400' : 'bg-white/15'}`} />)}
          </div>
          <p aria-live="polite" className="text-center text-sm text-slate-300">{t(status)}</p>
          {showDebug && <p className="text-[10px] text-slate-600">{debug}</p>}
        </>
      )}

      {info && (
        <div role="alertdialog" aria-modal="true" aria-label={t(info.title)} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-br from-violet-500/50 via-white/10 to-cyan-400/50 p-px shadow-2xl">
            <div className="rounded-[calc(1.5rem-1px)] bg-[#0b0d1a] p-6 text-left">
              <h3 className="text-lg font-semibold text-white">{t(info.title)}</h3>
              <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">{t('Try this')}</p>
              <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-300">{info.tips.map((tip) => <li key={tip}>{t(tip)}</li>)}</ul>
              <button type="button" onClick={() => setAttempt((a) => a + 1)} className="mt-5 w-full rounded-xl bg-gradient-to-r from-violet-500 to-cyan-400 px-5 py-2.5 font-semibold text-slate-950 transition hover:brightness-110">{t('Retry')}</button>
              {attempt >= 1 && onGiveUp && <button type="button" onClick={onGiveUp} className="mt-3 w-full text-center text-sm text-cyan-300 hover:underline">{t('Still not working? Ask the admin for help')}</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
