import { useStore } from './store';
import { activeSource, currencyOf, SYMBOL } from './services/priceSources';

export type ThemeId = 'tome' | 'oldborder' | 'moonwell' | 'boghex' | 'ember' | 'fever' | 'storm' | 'missile' | 'oil' | 'void';

/** Animated background for the livelier themes (drawn behind everything, touch-through). */
export type ThemeFx = 'trippy' | 'storm' | 'missiles' | 'oil' | 'void';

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
  fx?: ThemeFx;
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
  fever: {
    id: 'fever',
    name: 'Fever Dream',
    flavor: 'Someone cast Hallucinate on the playmat. The colours are breathing.',
    bg: '#0B0614',
    bg2: '#1F0A2E',
    panel: '#160B22',
    panelHi: '#2E1846',
    line: '#3D2160',
    ink: '#F6E9FF',
    faded: '#C3A3E0',
    dim: '#7D6499',
    accent: '#FF4FD8',
    accent2: '#3DF2E0',
    value: '#F7F06B',
    good: '#7CF29A',
    bad: '#FF6B6B',
    orb: ['#FFFFFF', '#FF4FD8', '#2A0B5C'],
    grain: 0.3,
    display: 'Fell',
    fx: 'trippy',
  },
  storm: {
    id: 'storm',
    name: 'Stormcall',
    flavor: 'Three damage to any target, and a little extra for the sky.',
    bg: '#05070D',
    bg2: '#0E1630',
    panel: '#0B1122',
    panelHi: '#1B2950',
    line: '#22335E',
    ink: '#E9EEFF',
    faded: '#9AA7CF',
    dim: '#5A6690',
    accent: '#FFE45C',
    accent2: '#7FB2FF',
    value: '#FFE45C',
    good: '#8FE3B0',
    bad: '#FF7A6B',
    orb: ['#FFFFFF', '#FFE45C', '#0D1A4A'],
    grain: 0.35,
    display: 'Cinzel',
    fx: 'storm',
  },
  missile: {
    id: 'missile',
    name: 'Magic Missile',
    flavor: 'Never misses. Unlike your opening hand.',
    bg: '#08061A',
    bg2: '#15104A',
    panel: '#100C2C',
    panelHi: '#251C5C',
    line: '#2E2470',
    ink: '#ECE8FF',
    faded: '#A79FE0',
    dim: '#6A62A8',
    accent: '#9C7BFF',
    accent2: '#FF8AE2',
    value: '#FFD36E',
    good: '#86F0C0',
    bad: '#FF7D9C',
    orb: ['#FFFFFF', '#9C7BFF', '#140A4A'],
    grain: 0.4,
    display: 'Cinzel',
    fx: 'missiles',
  },
  oil: {
    id: 'oil',
    name: 'Glistening Oil',
    flavor: "Black oil, white porcelain, and a small voice saying 'compleat'.",
    bg: '#050806',
    bg2: '#0B1512',
    panel: '#0A110F',
    panelHi: '#18261F',
    line: '#1F3129',
    ink: '#E4EDE6',
    faded: '#93A89C',
    dim: '#5A6C62',
    accent: '#7CFFB2',
    accent2: '#D8D2C4',
    value: '#E6F27A',
    good: '#7CFFB2',
    bad: '#FF6F5E',
    orb: ['#F2FFF6', '#2BCB7E', '#04110B'],
    grain: 0.5,
    display: 'Fell',
    fx: 'oil',
  },
  void: {
    id: 'void',
    name: 'Eldritch Void',
    flavor: 'Colourless, hungry and very large. It ingests your bulk.',
    bg: '#060608',
    bg2: '#111018',
    panel: '#0E0D13',
    panelHi: '#211F2B',
    line: '#2A2836',
    ink: '#E9E6EF',
    faded: '#A29DB0',
    dim: '#625D70',
    accent: '#C9C2DA',
    accent2: '#57E3D6',
    value: '#E3D29A',
    good: '#9BD8B8',
    bad: '#E07D7D',
    orb: ['#FFFFFF', '#8B84A3', '#0A0A12'],
    grain: 0.5,
    display: 'Cinzel',
    fx: 'void',
  },
};

export const THEME_ORDER: ThemeId[] = ['tome', 'oldborder', 'moonwell', 'boghex', 'ember', 'fever', 'storm', 'missile', 'oil', 'void'];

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
