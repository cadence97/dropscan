import React from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';

/**
 * Hand-drawn rune glyphs. Paths are deliberately a touch uneven (lines don't
 * meet perfectly, small overshoots) so they read as inked, not vector-perfect.
 * Based on Elder Futhark shapes, picked for meaning:
 *   Othala  ᛟ  inheritance, the hoard  -> Collections
 *   Tiwaz   ᛏ  the warrior's spear      -> Decks
 *   Perthro ᛈ  the lot-cup, mysteries   -> Oracle (AI)
 *   Mannaz  ᛗ  the self                 -> Sanctum (profile)
 */
export const RUNE_PATHS: Record<string, string> = {
  othala: 'M14 3.2 L21.6 11.1 L14.2 18.8 L6.3 10.9 Z M9.6 15.7 L4.4 24.6 M18.3 15.9 L23.7 24.4',
  tiwaz: 'M14.1 3.5 L13.9 25 M14 3.6 L6.6 11.8 M14.2 3.4 L21.5 11.6',
  perthro: 'M7.8 3.4 L8.1 24.8 M8 3.6 L13.6 9.2 L19.6 3.8 M8.1 24.6 L13.8 19 L19.9 24.3',
  mannaz: 'M7.2 3.3 L7.4 25 M20.9 3.1 L21 24.8 M7.3 3.6 L21 13.4 M20.8 3.5 L7.3 13.2',
  fehu: 'M9 3 L9.2 25 M9.1 9 L19.5 3.6 M9.1 15.2 L19.8 9.4',
  ansuz: 'M9 3 L9 25 M9 4 L19 10 M9 10.5 L19 16.5',
  kenaz: 'M19 4 L9 14 L19 24',
  sowilo: 'M18 3.5 L9.5 11 L18.5 16.8 L10 24.5',
  algiz: 'M14 3 L14 25 M14 13.5 L6.5 4.5 M14 13.5 L21.5 4.5',
  ingwaz: 'M14 3 L22 11 L14 19 L6 11 Z M14 19 L22 27 M14 19 L6 27',
};

export function Rune({ name, size = 26, color, weight = 2.1, glow }: { name: keyof typeof RUNE_PATHS | string; size?: number; color: string; weight?: number; glow?: string }) {
  const d = RUNE_PATHS[name] ?? RUNE_PATHS.othala;
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      {glow ? <Path d={d} stroke={glow} strokeWidth={weight * 3.2} strokeOpacity={0.22} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
      <Path d={d} stroke={color} strokeWidth={weight} strokeLinecap="square" strokeLinejoin="miter" fill="none" />
    </Svg>
  );
}

/** Little four-point sparkle used instead of emoji. */
export function Sparkle({ size = 12, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path d="M10 0.5 C10.8 7 13 9.2 19.5 10 C13 10.8 10.8 13 10 19.5 C9.2 13 7 10.8 0.5 10 C7 9.2 9.2 7 10 0.5 Z" fill={color} />
    </Svg>
  );
}

/** Ornamental viewfinder corner: an L with a small lozenge, drawn for top-left; rotate for others. */
export function Corner({ size = 30, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 30 30">
      <Path d="M2 28 L2 6 Q2 2 6 2 L28 2" stroke={color} strokeWidth={2.2} fill="none" />
      <Path d="M7 24 L7 9 Q7 7 9 7 L24 7" stroke={color} strokeWidth={0.9} strokeOpacity={0.6} fill="none" />
      <Path d="M2 2 m-2.5 0 l2.5 -2.5 l2.5 2.5 l-2.5 2.5 Z" fill={color} transform="translate(0.5 0.5)" />
      <Circle cx={28} cy={2} r={1.4} fill={color} />
      <Circle cx={2} cy={28} r={1.4} fill={color} />
    </Svg>
  );
}

/** Thin divider with a center diamond — a page ornament. */
export function Flourish({ width = 180, color }: { width?: number; color: string }) {
  const m = width / 2;
  return (
    <Svg width={width} height={12} viewBox={`0 0 ${width} 12`}>
      <Path d={`M0 6 L${m - 14} 6`} stroke={color} strokeWidth={0.8} strokeOpacity={0.7} />
      <Path d={`M${m + 14} 6 L${width} 6`} stroke={color} strokeWidth={0.8} strokeOpacity={0.7} />
      <G>
        <Path d={`M${m} 1 L${m + 5} 6 L${m} 11 L${m - 5} 6 Z`} stroke={color} strokeWidth={1} fill="none" />
        <Circle cx={m - 10} cy={6} r={1.3} fill={color} />
        <Circle cx={m + 10} cy={6} r={1.3} fill={color} />
      </G>
    </Svg>
  );
}

/** Mana pip used in deck stats. */
export function Pip({ color, size = 12 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12">
      <Circle cx={6} cy={6} r={5.2} fill={color} stroke="#000" strokeOpacity={0.45} strokeWidth={0.8} />
      <Circle cx={4.3} cy={4.2} r={1.6} fill="#fff" fillOpacity={0.35} />
    </Svg>
  );
}
