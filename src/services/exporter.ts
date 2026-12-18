import { Platform, Share } from 'react-native';
import { ScannedCard } from '../types';

/**
 * Plain-text list in the format Moxfield / Archidekt / ManaBox import:
 *   2 Sol Ring (CMM) 410
 *   1 Counterspell (MH2) 267 *F*
 */
export function toDeckList(cards: { card: ScannedCard; qty: number }[]) {
  return cards.map(({ card, qty }) => `${qty} ${card.name} (${card.setCode}) ${card.collectorNumber}${card.foil ? ' *F*' : ''}`).join('\n');
}

export function groupCards(cards: ScannedCard[]) {
  const m = new Map<string, { card: ScannedCard; qty: number }>();
  cards.forEach((c) => {
    const k = `${c.id}|${c.foil}`;
    const e = m.get(k);
    if (e) e.qty++;
    else m.set(k, { card: c, qty: 1 });
  });
  return [...m.values()].sort((a, b) => a.card.name.localeCompare(b.card.name));
}

/** CSV for spreadsheets / selling. */
export function toCSV(cards: ScannedCard[]) {
  const rows = groupCards(cards).map(({ card, qty }) =>
    [qty, `"${card.name.replace(/"/g, '""')}"`, card.setCode, card.collectorNumber, card.rarity, card.foil ? 'foil' : 'normal', card.condition ?? 'NM', card.priceUsd ?? ''].join(',')
  );
  return ['Quantity,Name,Set,Number,Rarity,Finish,Condition,Price USD', ...rows].join('\n');
}

export async function shareText(title: string, text: string) {
  if (Platform.OS === 'web') {
    try {
      await (navigator as any).clipboard?.writeText(text);
      // eslint-disable-next-line no-alert
      window.alert('Copied to clipboard');
    } catch {}
    return;
  }
  await Share.share({ title, message: text });
}
