import type { PriceMap, PriceKey } from './services/priceSources';

export type Condition = 'NM' | 'LP' | 'MP' | 'HP' | 'DMG';
export type ConfettiKind = 'mana' | 'runes' | 'hoard' | 'sparks' | 'starfall';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'mythic' | 'special' | 'bonus';

/** A single physical card the scanner identified. */
export interface ScannedCard {
  uid: string; // unique per physical copy
  id: string; // scryfall id
  name: string;
  setCode: string;
  setName: string;
  collectorNumber: string;
  rarity: Rarity;
  foil: boolean;
  condition?: Condition;
  watchBase?: number | null; // price-watch baseline (set when filed, reset after an alert)
  priceUsd: number | null; // adjusted for foil + condition
  prices?: PriceMap; // every source we know for this print
  priceFrom?: PriceKey | null; // which source the shown price came from
  priceNonfoil: number | null; // from the active source
  priceFoil: number | null;
  image?: string;
  imageSmall?: string; // 146px wide, for thumbnails
  imageLarge?: string;
  imageBack?: string; // second face of double-faced cards
  imageBackLarge?: string;
  artist?: string;
  typeLine: string;
  manaCost: string;
  cmc: number;
  colors: string[];
  oracleText?: string;
  scannedAt: number;
  /** Scryfall language code ('en', 'de', 'ja'…) */
  lang?: string;
  /** the name as printed, for non-English cards */
  printedName?: string;
  borderColor?: string; // 'black' | 'white' | 'borderless' | 'silver' | 'gold'
  frame?: string; // '1993' | '1997' | '2003' | '2015' | 'future'
  year?: number;
  /** ticked when this copy was bought on its own, not pulled from bulk (kept out of Best hits) */
  single?: boolean;
  /** the art alone, for matching the printing by its picture */
  artCrop?: string;
}

export interface Collection {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  cards: ScannedCard[];
}

export type DeckFormat = 'Commander' | 'Standard' | 'Modern' | 'Pioneer' | 'Casual';

export interface DeckEntry {
  key: string; // `${id}|${foil}` card print identity
  card: ScannedCard;
  qty: number;
}

export interface Deck {
  id: string;
  name: string;
  format: DeckFormat;
  createdAt: number;
  entries: DeckEntry[];
}

export interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  card?: ScannedCard;
}

export type DropTier = 'bulk' | 'rare' | 'epic' | 'legendary' | 'jackpot';

export interface PriceAlert {
  id: string;
  cardId: string;
  name: string;
  setCode: string;
  foil: boolean;
  image?: string;
  from: number;
  to: number;
  at: number;
  seen: boolean;
}

export interface SetInfo {
  code: string;
  name: string;
  count: number; // printed cards in the set
}
