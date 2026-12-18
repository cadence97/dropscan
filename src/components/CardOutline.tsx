import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Polygon } from 'react-native-svg';
import { Txt } from './ui';
import type { Quad } from '../scan/layout';

/**
 * The blue outline that hugs the card the camera has found. It glides to each new
 * position (looks arrive about once a second) instead of jumping, dashes while the
 * card is being read, and goes solid with the card's name once it's identified.
 */
export const SCAN_BLUE = '#4DA8FF';

interface Props {
  quad: Quad | null;
  mode: 'reading' | 'locked' | 'hold';
  label?: string | null;
}

export function CardOutline({ quad, mode, label }: Props) {
  const [shown, setShown] = useState<Quad | null>(quad);
  const from = useRef<Quad | null>(quad);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (!quad) {
      setShown(null);
      from.current = null;
      return;
    }
    const start = from.current;
    if (!start) {
      from.current = quad;
      setShown(quad);
      return;
    }
    const t0 = Date.now();
    const D = 180;
    const step = () => {
      const k = Math.min(1, (Date.now() - t0) / D);
      const e = 1 - (1 - k) * (1 - k);
      const q = quad.map((v, i) => start[i] + (v - start[i]) * e);
      from.current = q;
      setShown(q);
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [quad?.map((v) => Math.round(v)).join(',')]);

  if (!shown) return null;
  const pts = `${shown[0]},${shown[1]} ${shown[2]},${shown[3]} ${shown[4]},${shown[5]} ${shown[6]},${shown[7]}`;
  const solid = mode !== 'reading';
  const lx = Math.min(shown[0], shown[6]);
  const ly = Math.min(shown[1], shown[3]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg style={StyleSheet.absoluteFill}>
        <Polygon points={pts} fill={solid ? 'rgba(77,168,255,0.10)' : 'none'} stroke={SCAN_BLUE} strokeOpacity={0.28} strokeWidth={solid ? 12 : 8} strokeLinejoin="round" />
        <Polygon points={pts} fill="none" stroke={SCAN_BLUE} strokeWidth={solid ? 3 : 2.2} strokeLinejoin="round" strokeDasharray={solid ? undefined : '10 7'} />
        {[0, 2, 4, 6].map((i) => (
          <Circle key={i} cx={shown[i]} cy={shown[i + 1]} r={solid ? 4.5 : 3.5} fill={SCAN_BLUE} />
        ))}
      </Svg>
      {label && solid ? (
        <View style={[s.chip, { left: Math.max(6, lx), top: Math.max(4, ly - 28) }]}>
          <Txt v="bodyBold" numberOfLines={1} color="#fff" style={{ fontSize: 12 }}>
            {label}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  chip: { position: 'absolute', maxWidth: 240, backgroundColor: SCAN_BLUE, borderRadius: 5, paddingHorizontal: 8, paddingVertical: 3 },
});
