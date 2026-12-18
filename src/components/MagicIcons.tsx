import React from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';

/**
 * Tab icons, drawn by hand on a 32×32 grid. Lines are deliberately a little
 * uneven (small overshoots, ends that don't quite meet) so they read as inked.
 * Active state: thicker line, a soft glow behind, and the "magic bit" lit up.
 */
type P = { size?: number; color: string; glow?: string; on?: boolean };

function Wrap({ size = 28, glow, children, d }: { size?: number; glow?: string; children: React.ReactNode; d: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      {glow ? <Path d={d} stroke={glow} strokeOpacity={0.22} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
      {children}
    </Svg>
  );
}

/** Collection: a clasped grimoire with a star on the cover. */
const TOME = 'M7.2 6.1 C11 5.2 14.2 5.6 16 7.4 C17.9 5.5 21.2 5.1 24.9 6 L24.8 25.2 C21.2 24.4 18 24.8 16.1 26.6 C14.1 24.8 10.9 24.5 7.1 25.3 Z M16 7.5 L16.1 26.4';
export function TomeIcon({ size, color, glow, on }: P) {
  return (
    <Wrap size={size} glow={glow} d={TOME}>
      <Path d={TOME} stroke={color} strokeWidth={on ? 2.1 : 1.7} strokeLinejoin="round" fill={on ? color : 'none'} fillOpacity={0.12} />
      {/* page edges */}
      <Path d="M9.4 9.3 C11.3 8.9 13 9.1 14.2 9.9 M9.5 12.4 C11.3 12 13 12.2 14.1 13" stroke={color} strokeWidth={0.9} strokeOpacity={0.7} fill="none" />
      {/* clasp */}
      <Path d="M24.9 13.6 L27.3 13.7 L27.2 17.4 L24.8 17.3" stroke={color} strokeWidth={1.4} fill="none" />
      {/* cover star */}
      <Path d="M20.3 12.2 L21 14.3 L23.2 14.4 L21.4 15.6 L22.1 17.8 L20.3 16.5 L18.5 17.8 L19.2 15.6 L17.4 14.4 L19.6 14.3 Z" fill={color} fillOpacity={on ? 1 : 0.75} />
    </Wrap>
  );
}

/** Decks: three cards fanned out, the front one with a mana diamond. */
const FAN = 'M5.3 11.4 L12.6 7.9 L17.6 21.4 L10.3 24.9 Z M11.4 8.1 L18.9 6.4 L21.6 20.6 L14.2 22.3 Z';
export function FanIcon({ size, color, glow, on }: P) {
  return (
    <Wrap size={size} glow={glow} d={FAN}>
      <Path d={FAN} stroke={color} strokeWidth={1.4} strokeOpacity={0.75} strokeLinejoin="round" fill="none" />
      <Path d="M16.4 6.7 L24.4 7.3 L23.6 25.8 L15.6 25.2 Z" stroke={color} strokeWidth={on ? 2.1 : 1.7} strokeLinejoin="round" fill={on ? color : '#00000055'} fillOpacity={on ? 0.15 : 1} />
      <Path d="M20.1 12.4 L22.4 16.2 L20 20 L17.6 16.1 Z" stroke={color} strokeWidth={1.3} fill={on ? color : 'none'} />
    </Wrap>
  );
}

/** Ask AI: the seeing eye, a crystal iris with little rays. */
const EYE = 'M3.4 16.1 C7.4 9.6 11.6 7.9 16 7.9 C20.5 7.9 24.7 9.7 28.6 16 C24.6 22.4 20.4 24.1 16 24.1 C11.5 24.1 7.3 22.3 3.4 16.1 Z';
export function EyeIcon({ size, color, glow, on }: P) {
  return (
    <Wrap size={size} glow={glow} d={EYE}>
      <Path d={EYE} stroke={color} strokeWidth={on ? 2.1 : 1.7} strokeLinejoin="round" fill="none" />
      {/* crystal iris */}
      <Path d="M16 11.2 L20 16 L16 20.8 L12 16 Z" stroke={color} strokeWidth={1.4} fill={on ? color : 'none'} fillOpacity={0.35} />
      <Circle cx={16} cy={16} r={1.6} fill={color} />
      {/* rays */}
      <G stroke={color} strokeWidth={1.2} strokeLinecap="round" strokeOpacity={on ? 1 : 0.6}>
        <Path d="M16 2.6 L16 5.2" />
        <Path d="M8.6 4.6 L10 6.9" />
        <Path d="M23.4 4.6 L22 6.9" />
        <Path d="M16 26.9 L16 29.4" />
      </G>
    </Wrap>
  );
}

/** Profile: a wizard's hat, bent at the tip, with a moon and a star. */
const HAT = 'M4.2 24.6 C9.4 22.6 22.8 22.5 27.8 24.7 C23.4 26.9 8.9 27 4.2 24.6 Z M8.8 23.6 L15.2 5.4 C16.6 3.9 19.4 4.4 21.3 6.6 C19.2 6.2 17.6 6.9 17.4 8.4 L23.4 23.3';
export function HatIcon({ size, color, glow, on }: P) {
  return (
    <Wrap size={size} glow={glow} d={HAT}>
      <Path d={HAT} stroke={color} strokeWidth={on ? 2.1 : 1.7} strokeLinejoin="round" strokeLinecap="round" fill={on ? color : 'none'} fillOpacity={0.12} />
      {/* band */}
      <Path d="M10.4 19.6 C13.6 18.9 18.4 18.8 21.8 19.5" stroke={color} strokeWidth={1.3} fill="none" />
      {/* moon */}
      <Path d="M14.1 13.8 C13.1 15.7 14.5 17.5 16.4 17.2 C15 16.6 14.4 15.3 14.1 13.8 Z" fill={color} />
      {/* star */}
      <Path d="M19.1 11.4 L19.6 12.8 L21 12.9 L19.9 13.7 L20.3 15.1 L19.1 14.3 L17.9 15.1 L18.3 13.7 L17.2 12.9 L18.6 12.8 Z" fill={color} fillOpacity={on ? 1 : 0.75} />
    </Wrap>
  );
}

/** Scan tab: a crystal ball on a little claw stand. */
const BALL = 'M16 4.6 C21.6 4.6 25.4 8.7 25.4 13.9 C25.4 19.1 21.5 23 16 23 C10.5 23 6.6 19.1 6.6 13.9 C6.6 8.7 10.4 4.6 16 4.6 Z M9.6 21.3 L7.4 27.4 L24.6 27.4 L22.4 21.3';
export function CrystalIcon({ size, color, glow, on }: P) {
  return (
    <Wrap size={size} glow={glow} d={BALL}>
      <Path d={BALL} stroke={color} strokeWidth={on ? 2.1 : 1.7} strokeLinejoin="round" fill={on ? color : 'none'} fillOpacity={0.14} />
      {/* swirl + glint inside the glass */}
      <Path d="M11 15.6 C11.6 11.2 16.4 9.6 19.9 12.4" stroke={color} strokeWidth={1.3} strokeLinecap="round" fill="none" strokeOpacity={on ? 1 : 0.7} />
      <Path d="M12.4 9.2 C13.3 8.4 14.4 7.9 15.6 7.8" stroke={color} strokeWidth={1.6} strokeLinecap="round" fill="none" />
      <Path d="M16.6 16.9 L17.1 18.3 L18.5 18.4 L17.4 19.2 L17.8 20.6 L16.6 19.8 L15.4 20.6 L15.8 19.2 L14.7 18.4 L16.1 18.3 Z" fill={color} fillOpacity={on ? 1 : 0.7} />
    </Wrap>
  );
}
