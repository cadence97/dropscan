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
  ms: number;
}

const Native = requireOptionalNativeModule<{
  analyze(uri: string, finderW: number, finderH: number): Promise<VisionResult>;
  bootCheck(): string | null;
  bootOk(): boolean;
  saveCrash(text: string): boolean;
}>('DropScanVision');

export const visionAvailable = !!Native;

export function analyze(uri: string, finderW: number, finderH: number): Promise<VisionResult> {
  if (!Native) return Promise.reject(new Error('DropScanVision is not available on this platform'));
  return Native.analyze(uri, finderW, finderH);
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
