// lib/preload.ts - start downloading everything the face scan needs (results are cached; failures can be retried)
import { loadFaceApi } from './face';
import { loadLandmarker } from './vision';

export function preloadFaceScan() {
  loadLandmarker().catch(() => {});
  loadFaceApi().catch(() => {});
}
