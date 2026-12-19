import { RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { CameraView } from 'expo-camera';
import { ScannedCard } from '../types';
import { glance, look, Look, Rect } from './capture';
import { cluesFrom } from './parse';
import type { Quad } from './layout';
import { identify, quickName, refineByArt, sameName } from './match';

/**
 * The hands-free loop, built for speed (name first, printing second).
 *
 *   searching ─card edges─▶ found ─same spot twice─▶ locked ─title read─▶ reading
 *        ▲                                                                   │ name matched
 *        │                                                    ┌─── matched ◀─┘ (card added)
 *        └──────── card taken away ◀──── hold (same card still there) ◀──┘
 *
 *  - Frames come from the live preview (no shutter), several per second.
 *  - The name is matched on the phone against every card name, so it appears at once;
 *    the card is added as soon as the printing lookup returns.
 *  - The printing is then checked against the artwork in the background, and swapped
 *    if another printing's art is clearly closer (onRefine).
 *  - If a card sits in the frame but glances can't read it, one sharp photo is taken.
 *  - The same card isn't added twice in a row unless it leaves the frame in between.
 */
export type ScanPhase = 'off' | 'searching' | 'found' | 'locked' | 'reading' | 'matched' | 'hold' | 'unsure';
export type ScanHint = null | 'closer' | 'steady';

interface Opts {
  cam: RefObject<CameraView | null>;
  finder: { w: number; h: number };
  card: Rect;
  enabled: boolean;
  /** return false to refuse: the card will be offered again */
  onCard: (c: ScannedCard) => boolean;
  /** a better printing (by artwork) for a card already added */
  onRefine?: (uid: string, c: ScannedCard) => void;
}

/** how far along each phase is, for the filling outline */
export const PROGRESS: Record<ScanPhase, number> = { off: 0, searching: 0, found: 0.3, locked: 0.55, reading: 0.8, matched: 1, hold: 1, unsure: 0.45 };

const centre = (q: Quad) => [(q[0] + q[2] + q[4] + q[6]) / 4, (q[1] + q[3] + q[5] + q[7]) / 4];

export function useAutoScanner({ cam, finder, card, enabled, onCard, onRefine }: Opts) {
  const [phase, setPhase] = useState<ScanPhase>('off');
  const [lastMs, setLastMs] = useState(0);
  const [quad, setQuad] = useState<Quad | null>(null);
  const [hint, setHint] = useState<ScanHint>(null);
  /** the name as soon as it's recognised (before the printing is known) */
  const [seenName, setSeenName] = useState<string | null>(null);
  const busy = useRef(false);
  const blank = useRef(0);
  const prevQuad = useRef<Quad | null>(null);
  const unread = useRef(0); // looks with a card in view but no readable title
  const lastName = useRef<string | null>(null);
  const pending = useRef<string | null>(null);
  const geo = useRef({ finder, card });
  geo.current = { finder, card };
  const cbs = useRef({ onCard, onRefine });
  cbs.current = { onCard, onRefine };

  const handle = useCallback(async (seen: Look, manual: boolean): Promise<ScannedCard | null> => {
    setLastMs(seen.ms);
    // outline: keep it through one blank look so it doesn't flicker
    if (seen.quad) {
      blank.current = 0;
      setQuad(seen.quad);
    } else if (++blank.current >= 2) setQuad(null);
    setHint(seen.far ? 'closer' : seen.quad && !seen.anyText ? 'steady' : null);

    // still there? (centre moved less than 8% of the frame since last look)
    const steady =
      !!seen.quad &&
      !!prevQuad.current &&
      Math.hypot(centre(seen.quad)[0] - centre(prevQuad.current)[0], centre(seen.quad)[1] - centre(prevQuad.current)[1]) < geo.current.finder.w * 0.08;
    prevQuad.current = seen.quad;

    let clues = cluesFrom(seen.title, seen.footer);
    if (!clues.title && seen.whole.length) clues = { ...cluesFrom(seen.whole, []), set: clues.set, number: clues.number, artist: clues.artist, year: clues.year, modernFooter: clues.modernFooter, lang: clues.lang };

    if (!clues.title && !clues.set) {
      if (!seen.quad && blank.current >= 2) {
        // card taken away: the next one may be another copy of the same card
        lastName.current = null;
        pending.current = null;
        setSeenName(null);
        setPhase('searching');
      } else if (seen.quad) {
        unread.current++;
        setPhase((p) => (p === 'hold' ? 'hold' : steady ? 'locked' : 'found'));
      }
      return null;
    }
    unread.current = 0;

    // instant name from the on-phone list
    const fast = clues.title ? quickName(clues.title) : null;
    if (!manual && fast && lastName.current && sameName(fast, lastName.current)) {
      setPhase('hold');
      return null;
    }
    if (fast) setSeenName(fast);
    setPhase('reading');

    const m = await identify(clues, seen.border);
    if (!m) {
      setPhase('unsure');
      return null;
    }
    if (!manual && lastName.current && sameName(m.card.name, lastName.current)) {
      setPhase('hold');
      return null;
    }
    // a shaky name-only read must be seen twice; a clean one is trusted straight away
    const clean = m.confidence === 'exact' || (fast && sameName(fast, m.card.name) && clues.title && sameName(clues.title, m.card.name));
    if (!manual && !clean && pending.current !== m.card.name) {
      pending.current = m.card.name;
      return null;
    }
    pending.current = null;
    if (!cbs.current.onCard(m.card)) return null;
    lastName.current = m.card.name;
    setSeenName(m.card.name);
    setPhase('matched');

    // background: confirm the printing by its artwork
    if (m.confidence !== 'exact' && seen.art && cbs.current.onRefine) {
      refineByArt(m, seen.art)
        .then((better) => better && cbs.current.onRefine?.(m.card.uid, better.card))
        .catch(() => {});
    }
    return m.card;
  }, []);

  const once = useCallback(
    async (manual: boolean): Promise<ScannedCard | null> => {
      const c = cam.current;
      if (!c || busy.current || !geo.current.finder.w) return null;
      busy.current = true;
      try {
        // fast frame first; a real photo when the frame copy isn't available, on the orb
        // tap, or when a card has sat there unread for a few looks (focus / glare)
        const wantPhoto = manual || unread.current >= 4;
        let seen = wantPhoto ? null : await glance(c, geo.current.finder, geo.current.card);
        if (!seen) {
          if (!wantPhoto) unread.current = Math.max(unread.current, 4); // preview copy failed: photos it is
          seen = await look(c, geo.current.finder, geo.current.card);
          if (unread.current >= 4) unread.current = 0;
        }
        if (!seen) return null;
        return await handle(seen, manual);
      } finally {
        busy.current = false;
      }
    },
    [handle]
  );

  useEffect(() => {
    if (!enabled) {
      setPhase('off');
      setQuad(null);
      setSeenName(null);
      return;
    }
    let alive = true;
    setPhase('searching');
    (async () => {
      while (alive) {
        await once(false);
        await new Promise((r) => setTimeout(r, 40));
      }
    })();
    return () => {
      alive = false;
    };
  }, [enabled]);

  /** read right now (sharp photo) and add even if it's the same card again */
  const scanNow = useCallback(() => once(true), [once]);

  return { phase, progress: PROGRESS[phase], lastMs, scanNow, quad, hint, seenName };
}
