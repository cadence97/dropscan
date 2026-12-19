import { requireOptionalNativeModule } from 'expo-modules-core';

/** What one look at the camera photo found, in viewfinder pixels. */
export interface VisionLine {
  t: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface VisionResult {
  lines: VisionLine[];
  /** tl.x, tl.y, tr.x, tr.y, br.x, br.y, bl.x, bl.y, score, or null when no card edges were found */
  card: number[] | null;
  /** average RGB just inside the card's left and right edges */
  border: number[] | null;
  /** art fingerprint of the found card (8 x 6 x RGB, normalised), null without a card */
  art: number[] | null;
  ms: number;
  /** analyzeView only: false when the camera frame couldn't be copied */
  grabbed?: boolean;
}

const Native = requireOptionalNativeModule<{
  analyze(uri: string, finderW: number, finderH: number): Promise<VisionResult>;
  analyzeView(viewTag: number, finderW: number, finderH: number): Promise<VisionResult>;
  artDistance(sig: number[], urls: string[]): Promise<number[]>;
  bootCheck(): string | null;
  bootOk(): boolean;
  saveCrash(text: string): boolean;
}>('DropScanVision');

export const visionAvailable = !!Native;

export function analyze(uri: string, finderW: number, finderH: number): Promise<VisionResult> {
  if (!Native) return Promise.reject(new Error('DropScanVision is not available on this platform'));
  return Native.analyze(uri, finderW, finderH);
}

/** Reads the frame the camera preview shows right now: no shutter, no photo file. */
export function analyzeView(viewTag: number, finderW: number, finderH: number): Promise<VisionResult> {
  if (!Native?.analyzeView) return Promise.reject(new Error('analyzeView not available'));
  return Native.analyzeView(viewTag, finderW, finderH);
}

/** Distance from a scanned art fingerprint to each image's art (lower = closer, 9 = failed). */
export function artDistance(sig: number[], urls: string[]): Promise<number[]> {
  if (!Native?.artDistance) return Promise.resolve(urls.map(() => 9));
  return Native.artDistance(sig, urls).catch(() => urls.map(() => 9));
}

/** Saved report from a crash on the previous run (null if it went fine). Marks this run as starting. */
export function bootCheck(): string | null {
  try {
    return Native?.bootCheck() ?? null;
  } catch {
    return null;
  }
}
export function bootOk() {
  try {
    Native?.bootOk();
  } catch {}
}
export function saveCrash(text: string) {
  try {
    Native?.saveCrash(text);
  } catch {}
}
