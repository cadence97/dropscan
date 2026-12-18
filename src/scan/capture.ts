import { CameraView } from 'expo-camera';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { extractTextFromImage, isSupported } from 'expo-text-extractor';
import { File } from 'expo-file-system';
import { onePixel } from './png';
import { Border } from './match';

/**
 * One look at the card: a silent low-res photo, cropped to the parts of the
 * card that carry text, read on-device by ML Kit (no network, no cost).
 *
 * Geometry: the preview fills the viewfinder with "cover" scaling, so a point
 * in the viewfinder maps back to the photo by undoing that scale and offset.
 */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Look {
  title: string[];
  footer: string[];
  whole: string[] | null;
  border: Border;
  ms: number;
}

export const ocrAvailable = isSupported;

/** Card regions as fractions of the card (x, y, w, h), with a little slack for imperfect framing. */
const REGIONS = {
  title: { x: 0.0, y: -0.02, w: 1.0, h: 0.16 },
  footer: { x: -0.02, y: 0.86, w: 0.66, h: 0.16 },
  edge: { x: 0.004, y: 0.3, w: 0.028, h: 0.4 }, // left border strip, for white/black
};

export async function look(cam: CameraView, finder: { w: number; h: number }, card: Rect, wantWhole: boolean): Promise<Look | null> {
  const t0 = Date.now();
  let photo;
  try {
    photo = await cam.takePictureAsync({ quality: 0.5, shutterSound: false, skipProcessing: false, exif: false });
  } catch {
    return null;
  }
  if (!photo?.uri) return null;
  const W = photo.width;
  const H = photo.height;
  const s = Math.max(finder.w / W, finder.h / H); // cover scale
  const ox = (finder.w - W * s) / 2;
  const oy = (finder.h - H * s) / 2;
  const toPhoto = (r: Rect) => {
    const x = Math.max(0, (r.x - ox) / s);
    const y = Math.max(0, (r.y - oy) / s);
    const w = Math.min(W - x, r.w / s);
    const h = Math.min(H - y, r.h / s);
    return { originX: Math.round(x), originY: Math.round(y), width: Math.max(8, Math.round(w)), height: Math.max(8, Math.round(h)) };
  };
  const region = (f: { x: number; y: number; w: number; h: number }) => toPhoto({ x: card.x + f.x * card.w, y: card.y + f.y * card.h, w: f.w * card.w, h: f.h * card.h });

  const temp: string[] = [photo.uri];
  const crop = async (r: ReturnType<typeof toPhoto>, width: number) => {
    const ref = await ImageManipulator.manipulate(photo.uri).crop(r).resize({ width }).renderAsync();
    const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
    temp.push(out.uri);
    return out;
  };

  try {
    const [titleImg, footImg] = await Promise.all([crop(region(REGIONS.title), 900), crop(region(REGIONS.footer), 900)]);
    const [title, footer, border] = await Promise.all([extractTextFromImage(titleImg.uri), extractTextFromImage(footImg.uri), sampleBorder(photo.uri, region(REGIONS.edge))]);
    let whole: string[] | null = null;
    if (wantWhole) {
      const all = await crop(toPhoto(card), 1100);
      whole = await extractTextFromImage(all.uri);
    }
    return { title, footer, whole, border, ms: Date.now() - t0 };
  } catch {
    return null;
  } finally {
    // one look a second adds up fast: clear every temp image straight away
    temp.forEach((u) => {
      try {
        new File(u).delete();
      } catch {}
    });
  }
}

/** Average colour of the card's left edge: shrink the strip to one pixel, decode the PNG. */
async function sampleBorder(uri: string, r: { originX: number; originY: number; width: number; height: number }): Promise<Border> {
  try {
    const ref = await ImageManipulator.manipulate(uri).crop(r).resize({ width: 1, height: 1 }).renderAsync();
    const img = await ref.saveAsync({ format: SaveFormat.PNG, base64: true });
    const rgb = onePixel(img.base64 ?? '');
    if (!rgb) return null;
    const [R, G, B] = rgb;
    const lum = 0.2126 * R + 0.7152 * G + 0.0722 * B;
    const sat = Math.max(R, G, B) - Math.min(R, G, B);
    if (sat > 60) return null; // coloured: probably not looking at the border
    if (lum > 165) return 'white';
    if (lum < 70) return 'black';
    return null;
  } catch {
    return null;
  }
}
