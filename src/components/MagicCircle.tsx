import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { Theme } from '../theme';
import { RUNE_PATHS } from './Runes';

const GLYPHS = ['fehu', 'kenaz', 'algiz', 'sowilo', 'ingwaz', 'ansuz', 'perthro', 'tiwaz', 'mannaz', 'othala', 'fehu', 'kenaz'];

/**
 * A summoning circle drawn faintly behind the card frame. It idles at low
 * opacity and lights up and speeds up while a scan is being read.
 */
export default function MagicCircle({ t, size, active }: { t: Theme; size: number; active: boolean }) {
  const spin = useRef(new Animated.Value(0)).current;
  const fast = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const l = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 60000, easing: Easing.linear, useNativeDriver: true }));
    l.start();
    return () => l.stop();
  }, []);

  useEffect(() => {
    Animated.timing(glow, { toValue: active ? 1 : 0, duration: active ? 180 : 600, useNativeDriver: true }).start();
    if (!active) return;
    fast.setValue(0);
    const l = Animated.loop(Animated.timing(fast, { toValue: 1, duration: 1800, easing: Easing.linear, useNativeDriver: true }));
    l.start();
    return () => l.stop();
  }, [active]);

  const outer = Animated.add(spin, fast).interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'], extrapolate: 'extend' });
  const inner = Animated.add(spin, fast).interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-540deg'], extrapolate: 'extend' });
  const opacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.16, 0.75] });
  const scale = glow.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.04] });

  // hexagram points
  const hex = (r: number, off: number) =>
    Array.from({ length: 3 }, (_, i) => {
      const a = off + (i * Math.PI * 2) / 3 - Math.PI / 2;
      return `${50 + Math.cos(a) * r} ${50 + Math.sin(a) * r}`;
    });
  const tri1 = hex(30, 0);
  const tri2 = hex(30, Math.PI / 3);

  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', width: size, height: size, opacity, transform: [{ scale }] }}>
      <Animated.View style={{ position: 'absolute', width: size, height: size, transform: [{ rotate: outer }] }}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Circle cx={50} cy={50} r={48} stroke={t.accent} strokeWidth={0.4} fill="none" />
          <Circle cx={50} cy={50} r={44.5} stroke={t.accent} strokeWidth={0.25} fill="none" />
          {GLYPHS.map((g, i) => {
            const a = (i / GLYPHS.length) * Math.PI * 2;
            const x = 50 + Math.cos(a) * 46.3 - 1.6;
            const y = 50 + Math.sin(a) * 46.3 - 1.6;
            return (
              <G key={i} transform={`translate(${x} ${y}) scale(0.115) rotate(${(a * 180) / Math.PI + 90} 14 14)`}>
                <Path d={RUNE_PATHS[g]} stroke={t.accent} strokeWidth={3.4} fill="none" />
              </G>
            );
          })}
        </Svg>
      </Animated.View>
      <Animated.View style={{ position: 'absolute', width: size, height: size, transform: [{ rotate: inner }] }}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Path d={`M${tri1[0]} L${tri1[1]} L${tri1[2]} Z`} stroke={t.accent} strokeWidth={0.35} fill="none" />
          <Path d={`M${tri2[0]} L${tri2[1]} L${tri2[2]} Z`} stroke={t.accent} strokeWidth={0.35} fill="none" />
          <Circle cx={50} cy={50} r={30} stroke={t.accent} strokeWidth={0.3} strokeDasharray="0.8 1.6" fill="none" />
          <Circle cx={50} cy={50} r={15} stroke={t.accent} strokeWidth={0.3} fill="none" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}
