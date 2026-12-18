import { ScannedCard } from '../types';
import { mapCard, scryGet as realGet } from '../services/scryfall';

/** swappable for tests */
let scryGet: (path: string) => Promise<any> = realGet;
export const __setFetcher = (f: (path: string) => Promise<any>) => (scryGet = f);
import { Clues, nameMatch, setCodeVariants } from './parse';

/**
 * Clues → exact printing.
 *   1. Set code + collector number (2015+ cards): one exact lookup, then check the
 *      name agrees with the title we read. This is the near-certain path.
 *   2. Otherwise, name: Scryfall fuzzy match on the title, then pick the printing
 *      that best fits the artist, © year and border colour we saw.
 * Everything is cached, so holding the same card in view costs no extra requests.
 */
export type Border = 'white' | 'black' | null;
export interface Match {
  card: ScannedCard;
  confidence: 'exact' | 'name';
  key: string; // print identity for de-duplication
}

const printCache = new Map<string, any | null>(); // "set/num" → raw card | null
const nameCache = new Map<string, string | null>(); // ocr title → canonical name | null
const printsCache = new Map<string, any[]>(); // name → raw prints

async function bySetNumber(set: string, num: string): Promise<any | null> {
  for (const code of setCodeVariants(set)) {
    const k = `${code}/${num}`;
    if (printCache.has(k)) {
      const v = printCache.get(k);
      if (v) return v;
      continue;
    }
    try {
      const c = await scryGet(`/cards/${code.toLowerCase()}/${encodeURIComponent(num)}`);
      printCache.set(k, c);
      return c;
    } catch {
      printCache.set(k, null);
    }
  }
  return null;
}

async function resolveName(title: string): Promise<string | null> {
  const k = title.toLowerCase();
  if (nameCache.has(k)) return nameCache.get(k)!;
  let name: string | null = null;
  try {
    name = (await scryGet(`/cards/named?fuzzy=${encodeURIComponent(title)}`)).name;
  } catch {
    try {
      const ac = await scryGet(`/cards/autocomplete?q=${encodeURIComponent(title)}`);
      const best = (ac.data ?? [])[0];
      if (best && nameMatch(title, best) >= 0.75) name = best;
    } catch {}
  }
  // fuzzy can return a near-miss; insist on a reasonable resemblance
  if (name && nameMatch(title, name) < 0.6) name = null;
  nameCache.set(k, name);
  return name;
}

async function printsOf(name: string): Promise<any[]> {
  if (printsCache.has(name)) return printsCache.get(name)!;
  const out: any[] = [];
  let url: string | null = `/cards/search?q=${encodeURIComponent(`!"${name}" game:paper`)}&unique=prints&order=released&dir=desc`;
  let pages = 0;
  while (url && pages < 3) {
    const r: any = await scryGet(url);
    out.push(...(r.data ?? []));
    url = r.has_more ? r.next_page : null;
    pages++;
  }
  printsCache.set(name, out);
  return out;
}

function score(c: any, clues: Clues, border: Border) {
  let s = 0;
  const year = parseInt(String(c.released_at ?? '').slice(0, 4), 10);
  if (clues.set && setCodeVariants(clues.set).includes(String(c.set).toUpperCase())) s += 6;
  if (clues.number && String(c.collector_number).toLowerCase() === clues.number) s += 4;
  if (clues.artist && c.artist && nameMatch(clues.artist, c.artist) >= 0.7) s += 3;
  if (clues.year && year && Math.abs(year - clues.year) <= 1) s += 2;
  if (border && c.border_color === border) s += 2;
  if (border && c.border_color && c.border_color !== border && (c.border_color === 'white' || c.border_color === 'black')) s -= 3;
  // the "SET • EN" footer only exists on 2015+ frames
  if (clues.modernFooter && c.frame && c.frame !== '2015' && c.frame !== 'future') s -= 2;
  if (!clues.modernFooter && clues.year && c.frame === '2015') s -= 2;
  // promos / oversized / digital rarely come out of a bulk box
  if (c.promo || c.oversized || c.digital) s -= 2;
  return s;
}

export async function identify(clues: Clues, border: Border): Promise<Match | null> {
  // 1. exact printing from the footer
  if (clues.set && clues.number) {
    const c = await bySetNumber(clues.set, clues.number);
    if (c && (!clues.title || nameMatch(clues.title, c.name) >= 0.55)) {
      return { card: mapCard(c, onlyFoil(c)), confidence: 'exact', key: c.id };
    }
  }
  // 2. by name, then choose the printing
  if (!clues.title) return null;
  const name = await resolveName(clues.title);
  if (!name) return null;
  let prints: any[] = [];
  try {
    prints = await printsOf(name);
  } catch {}
  if (!prints.length) {
    try {
      const c = await scryGet(`/cards/named?exact=${encodeURIComponent(name)}`);
      return { card: mapCard(c, onlyFoil(c)), confidence: 'name', key: c.id };
    } catch {
      return null;
    }
  }
  let best = prints[0];
  let bestScore = -99;
  let second = -99;
  for (const p of prints) {
    const sc = score(p, clues, border);
    if (sc > bestScore) {
      second = bestScore;
      best = p;
      bestScore = sc;
    } else if (sc > second) second = sc;
  }
  // certain when the clues clearly single out one printing (e.g. artist + © year + border all agree)
  const exactish = bestScore >= 7 && bestScore - second >= 3;
  return { card: mapCard(best, onlyFoil(best)), confidence: exactish ? 'exact' : 'name', key: best.id };
}

/** Some printings only exist in foil; everything else starts as non-foil (tap to change). */
const onlyFoil = (c: any) => !(c.finishes ?? ['nonfoil']).includes('nonfoil');
