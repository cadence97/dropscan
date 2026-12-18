import { inflate } from 'pako';

/** Minimal PNG reader for a 1×1 image: inflate IDAT, skip the filter byte, read RGB. */
export function onePixel(b64: string): [number, number, number] | null {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  let p = 8;
  const idat: Uint8Array[] = [];
  let colorType = 2;
  while (p + 8 <= bytes.length) {
    const len = (bytes[p] << 24) | (bytes[p + 1] << 16) | (bytes[p + 2] << 8) | bytes[p + 3];
    const type = String.fromCharCode(bytes[p + 4], bytes[p + 5], bytes[p + 6], bytes[p + 7]);
    const data = bytes.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') colorType = data[9];
    if (type === 'IDAT') idat.push(data);
    if (type === 'IEND') break;
    p += 12 + len;
  }
  if (!idat.length) return null;
  const all = new Uint8Array(idat.reduce((n, d) => n + d.length, 0));
  let o = 0;
  idat.forEach((d) => (all.set(d, o), (o += d.length)));
  const raw = inflate(all);
  if (colorType === 0 || colorType === 4) return [raw[1], raw[1], raw[1]]; // greyscale
  return [raw[1], raw[2], raw[3]];
}
