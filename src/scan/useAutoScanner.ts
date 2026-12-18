import { RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { CameraView } from 'expo-camera';
import { ScannedCard } from '../types';
import { look, Rect } from './capture';
import { cluesFrom } from './parse';
import type { Quad } from './layout';
import { identify } from './match';

/**
 * The hands-free loop.
 *
 *   searching ──text seen──▶ reading ──identified──▶ locked ──▶ hold (same card still there)
 *       ▲                                                          │
 *       └──────────── card removed / a different card ◀────────────┘
 *
 * Accuracy rules (the "99%" part):
 *  - Set code + collector number that agree with the title: accepted from one look.
 *  - Name-only matches must be read the same way on two looks in a row.
 *  - The same printing is never added twice in a row unless the frame went empty
 *    in between (so holding a card still doesn't spam your pile, but scanning
 *    four copies one after another still counts four).
 */
export type ScanPhase = 'off' | 'searching' | 'reading' | 'locked' | 'hold' | 'unsure';
export type ScanHint = null | 'closer' | 'steady';

interface Opts {
  cam: RefObject<CameraView | null>;
  finder: { w: number; h: number };
  card: Rect;
  enabled: boolean;
  /** return false to refuse (e.g. out of scans): the card will be offered again */
  onCard: (c: ScannedCard) => boolean;
}

export function useAutoScanner({ cam, finder, card, enabled, onCard }: Opts) {
  const [phase, setPhase] = useState<ScanPhase>('off');
  const [lastMs, setLastMs] = useState(0);
  /** outline of the card currently in view (viewfinder px), null when none */
  const [quad, setQuad] = useState<Quad | null>(null);
  const [hint, setHint] = useState<ScanHint>(null);
  const blank = useRef(0);
  const busy = useRef(false);
  const lastKey = useRef<string | null>(null);
  const pending = useRef<string | null>(null);
  const misses = useRef(0);
  const geo = useRef({ finder, card });
  geo.current = { finder, card };
  const cb = useRef(onCard);
  cb.current = onCard;

  const once = useCallback(async (manual: boolean): Promise<ScannedCard | null> => {
    const c = cam.current;
    if (!c || busy.current || !geo.current.finder.w) return null;
    busy.current = true;
    try {
      const seen = await look(c, geo.current.finder, geo.current.card);
      if (!seen) return null;
      setLastMs(seen.ms);
      // keep the outline on screen through one blank look so it doesn't flicker
      if (seen.quad) {
        blank.current = 0;
        setQuad(seen.quad);
      } else if (++blank.current >= 2) setQuad(null);
      setHint(seen.far ? 'closer' : seen.quad && !seen.anyText ? 'steady' : null);
      let clues = cluesFrom(seen.title, seen.footer);
      if (!clues.title && seen.whole.length) clues = { ...clues, ...cluesFrom(seen.whole, []), ...pick(clues) };
      if (!clues.title && !clues.set) {
        // nothing readable: the card was taken away (or isn't in the frame yet)
        misses.current++;
        if (misses.current >= 2) {
          lastKey.current = null;
          pending.current = null;
        }
        setPhase(seen.quad ? 'reading' : 'searching');
        return null;
      }
      setPhase((p) => (p === 'hold' ? 'hold' : 'reading'));
      const m = await identify(clues, seen.border);
      if (!m) {
        misses.current++;
        setPhase('unsure');
        return null;
      }
      misses.current = 0;
      if (!manual && m.key === lastKey.current) {
        setPhase('hold');
        return null;
      }
      if (!manual && m.confidence === 'name' && pending.current !== m.key) {
        pending.current = m.key; // see it once more before trusting a name-only read
        return null;
      }
      pending.current = null;
      if (!cb.current(m.card)) return null;
      lastKey.current = m.key;
      setPhase('locked');
      return m.card;
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setPhase('off');
      setQuad(null);
      return;
    }
    let alive = true;
    setPhase('searching');
    (async () => {
      while (alive) {
        await once(false);
        await new Promise((r) => setTimeout(r, 120));
      }
    })();
    return () => {
      alive = false;
    };
  }, [enabled]);

  /** Orb tap: read right now and add even if it's the same card again. */
  const scanNow = useCallback(() => once(true), []);

  return { phase, lastMs, scanNow, quad, hint };
}

const pick = (c: { set: string | null; number: string | null; artist: string | null; year: number | null; modernFooter: boolean }) => ({
  set: c.set,
  number: c.number,
  artist: c.artist,
  year: c.year,
  modernFooter: c.modernFooter,
});
