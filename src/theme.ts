import { useStore } from './store';
import { activeSource, currencyOf, SYMBOL } from './services/priceSources';

export type ThemeId = 'tome' | 'oldborder' | 'moonwell' | 'boghex' | 'ember';

export interface Theme {
  id: ThemeId;
  name: string;
  flavor: string;
  bg: string; // page
  bg2: string; // top of the vignette
  panel: string; // cards / sheets
  panelHi: string; // raised edge highlight
  line: string; // hairlines
  ink: string; // main text
  faded: string; // secondary text
  dim: string; // tertiary
  accent: string; // runes, active state
  accent2: string; // secondary accent
  value: string; // money
  good: string;
  bad: string;
  orb: [string, string, string]; // core, mid, edge
  grain: number; // texture opacity
  display: 'Cinzel' | 'Fell'; // heading face
}

export const THEMES: Record<ThemeId, Theme> = {
  tome: {
    id: 'tome',
    name: 'Arcane Tome',
    flavor: 'Gold leaf and lamp-black, like a spellbook left open overnight.',
    bg: '#0D0A07',
    bg2: '#18110A',
    panel: '#17110C',
    panelHi: '#2A1F14',
    line: '#3A2B1B',
    ink: '#ECDDBF',
    faded: '#A8936F',
    dim: '#6E5E46',
    accent: '#D1A651',
    accent2: '#8E3B32',
    value: '#E9C46E',
    good: '#9BC27A',
    bad: '#D0675A',
    orb: ['#E9DEFF', '#6C4BD6', '#170D3D'],
    grain: 0.55,
    display: 'Cinzel',
  },
  oldborder: {
    id: 'oldborder',
    name: 'Old Border',
    flavor: 'Brown stone frames and blotchy ink. Smells like a 1994 shoebox.',
    bg: '#100D0A',
    bg2: '#1C1610',
    panel: '#1D1813',
    panelHi: '#3A3024',
    line: '#4A3D2E',
    ink: '#F0E4CB',
    faded: '#B59F7E',
    dim: '#7A6A53',
    accent: '#C08D4E',
    accent2: '#5C7A4A',
    value: '#E6C27A',
    good: '#A8C47C',
    bad: '#C96A55',
    orb: ['#FFF1CF', '#C0802F', '#3B1F08'],
    grain: 0.8,
    display: 'Fell',
  },
  moonwell: {
    id: 'moonwell',
    name: 'Moonwell',
    flavor: 'Cold silver water. The island mage reads the tide for prices.',
    bg: '#060A11',
    bg2: '#0C1524',
    panel: '#0D1520',
    panelHi: '#1A2A40',
    line: '#1F3149',
    ink: '#DCE7F3',
    faded: '#8CA2BB',
    dim: '#566A83',
    accent: '#86CBEF',
    accent2: '#C9D6E8',
    value: '#E8D592',
    good: '#8FD3B5',
    bad: '#E58383',
    orb: ['#F2FBFF', '#3A8FCC', '#071A33'],
    grain: 0.4,
    display: 'Cinzel',
  },
  boghex: {
    id: 'boghex',
    name: 'Bog Hex',
    flavor: 'Swamp-light and plum smoke. Something in the water is watching.',
    bg: '#080A07',
    bg2: '#11160E',
    panel: '#11150E',
    panelHi: '#222B1B',
    line: '#2A3421',
    ink: '#DFE7D0',
    faded: '#95A283',
    dim: '#5F6B51',
    accent: '#A3D35F',
    accent2: '#8C5A9E',
    value: '#D8D27A',
    good: '#A3D35F',
    bad: '#D9735E',
    orb: ['#F1FFD8', '#5E8C2A', '#140F1E'],
    grain: 0.6,
    display: 'Fell',
  },
  ember: {
    id: 'ember',
    name: 'Ember Forge',
    flavor: 'Anvil sparks and cinder glass. Every pull comes out hot.',
    bg: '#0E0705',
    bg2: '#1C0D08',
    panel: '#1B0E0A',
    panelHi: '#341A11',
    line: '#432217',
    ink: '#F5E3D2',
    faded: '#BE9781',
    dim: '#7E5D4C',
    accent: '#F08F3E',
    accent2: '#C2392C',
    value: '#F6C66A',
    good: '#B8CF77',
    bad: '#F0705E',
    orb: ['#FFF3D6', '#E0611E', '#360A05'],
    grain: 0.6,
    display: 'Cinzel',
  },
};

export const THEME_ORDER: ThemeId[] = ['tome', 'oldborder', 'moonwell', 'boghex', 'ember'];

export function useTheme(): Theme {
  const id = useStore((s) => s.settings.theme);
  return THEMES[id] ?? THEMES.tome;
}

/** Font family names registered in App.tsx */
export const F = {
  cinzel: 'Cinzel_700Bold',
  cinzelBlack: 'Cinzel_900Black',
  fell: 'IMFellEnglish_400Regular',
  fellItalic: 'IMFellEnglish_400Regular_Italic',
  body: 'AlegreyaSans_400Regular',
  bodyMed: 'AlegreyaSans_500Medium',
  bodyBold: 'AlegreyaSans_700Bold',
  bodyBlack: 'AlegreyaSans_800ExtraBold',
};

export const displayFont = (t: Theme, heavy = false) => (t.display === 'Fell' ? F.fell : heavy ? F.cinzelBlack : F.cinzel);

export const RARITY_COLOR: Record<string, string> = {
  common: '#BDB6A8',
  uncommon: '#A9C2D3',
  rare: '#E3BC5A',
  mythic: '#E8743A',
  special: '#B48AE0',
  bonus: '#B48AE0',
};

export const MANA_COLOR: Record<string, string> = {
  W: '#F4ECCF',
  U: '#4F9AD6',
  B: '#8B7D8F',
  R: '#E35B44',
  G: '#4AA86E',
  C: '#B3AC9F',
};

/** Formats in the active source's currency: $12.50, €11.20, tix 3.10 */
export function money(n: number | null | undefined, digits = 2) {
  if (n == null || isNaN(n)) return '—';
  const sign = n < 0 ? '-' : '';
  return `${sign}${SYMBOL[currencyOf(activeSource())]}${Math.abs(n).toFixed(digits)}`;
}

/** hex + alpha helper: alpha('#aabbcc', 0.2) */
export function alpha(hex: string, a: number) {
  const v = Math.round(Math.max(0, Math.min(1, a)) * 255)
    .toString(16)
    .padStart(2, '0');
  return hex.length === 7 ? hex + v : hex;
}
