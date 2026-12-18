import { CameraView } from 'expo-camera';
import { File } from 'expo-file-system';
import { analyze, visionAvailable } from '../../modules/dropscan-vision';
import { Border } from './match';
import { borderFrom, Quad, quadSize, readRegions, Rect, rectQuad, textFits } from './layout';

/**
 * One look at the card: a silent photo, handed to the on-device vision module,
 * which finds the card's corners and reads every line of text with its position.
 * No network, no cost, roughly half a second on a mid-range phone.
 */
export type { Rect } from './layout';

export interface Look {
  title: string[];
  footer: string[];
  whole: string[];
  border: Border;
  /** the card's outline (viewfinder px) when its edges were found and agree with the text */
  quad: Quad | null;
  /** some text was seen at all */
  anyText: boolean;
  /** a card was found but it's small in the frame */
  far: boolean;
  ms: number;
}

export const ocrAvailable = visionAvailable;

export async function look(cam: CameraView, finder: { w: number; h: number }, guide: Rect): Promise<Look | null> {
  const t0 = Date.now();
  let photo;
  try {
    photo = await cam.takePictureAsync({ quality: 0.6, shutterSound: false, exif: false });
  } catch {
    return null;
  }
  if (!photo?.uri) return null;
  try {
    const r = await analyze(photo.uri, finder.w, finder.h);
    const found = r.card ? r.card.slice(0, 8) : null;
    const quad = found && textFits(r.lines, found) ? found : null;
    const regions = readRegions(r.lines, quad ?? rectQuad(guide));
    return {
      title: regions.title,
      footer: regions.footer,
      whole: regions.all,
      border: quad ? borderFrom(r.border) : null,
      quad,
      anyText: r.lines.some((l) => /[A-Za-z]{3}/.test(l.t)),
      far: !!quad && quadSize(quad).w < guide.w * 0.5,
      ms: Date.now() - t0,
    };
  } catch {
    return null;
  } finally {
    // a photo a second adds up fast: delete each one straight away
    try {
      new File(photo.uri).delete();
    } catch {}
  }
}

export { pickPictureSize } from './layout';
