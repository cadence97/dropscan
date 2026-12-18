import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, StyleSheet, View } from 'react-native';
import { AD_SECONDS } from '../store';
import { useTheme } from '../theme';
import { Backdrop, Btn, Txt } from './ui';
import { Flourish } from './Runes';
import Orb from './Orb';

/**
 * MOCK rewarded ad (15 s, can't skip). For production replace the middle
 * section with react-native-google-mobile-ads `RewardedAd` and call
 * `onReward()` from its EARNED_REWARD event (needs `npx expo run:android`).
 */
export default function AdModal({ visible, onReward, onGoPro }: { visible: boolean; onReward: () => void; onGoPro: () => void }) {
  const t = useTheme();
  const [left, setLeft] = useState(AD_SECONDS);
  const prog = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    setLeft(AD_SECONDS);
    prog.setValue(0);
    Animated.timing(prog, { toValue: 1, duration: AD_SECONDS * 1000, easing: Easing.linear, useNativeDriver: false }).start();
    const iv = setInterval(() => setLeft((l) => (l <= 1 ? (clearInterval(iv), 0) : l - 1)), 1000);
    return () => clearInterval(iv);
  }, [visible]);

  const done = left === 0;
  const width = prog.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={() => {}}>
      <Backdrop>
        <View style={s.wrap}>
          <View>
            <View style={s.top}>
              <View style={[s.tag, { borderColor: t.value }]}>
                <Txt v="label" color={t.value}>
                  SPONSORED
                </Txt>
              </View>
              <Txt v="bodyBold" color={t.faded}>
                {done ? 'Done' : `${left}s`}
              </Txt>
            </View>
            <View style={[s.track, { backgroundColor: t.line }]}>
              <Animated.View style={{ height: 2, width, backgroundColor: t.value }} />
            </View>
          </View>

          <View style={{ alignItems: 'center' }}>
            <View style={[s.adBox, { borderColor: t.line }]}>
              <Txt v="label">AD SLOT</Txt>
              <Txt v="flavor" style={{ textAlign: 'center', marginTop: 8 }}>
                A real 15-second AdMob video plays here once you plug in your ad unit.
              </Txt>
            </View>
          </View>

          <View style={{ alignItems: 'center', gap: 14 }}>
            <Orb t={t} size={92} casting={done} />
            <Flourish width={180} color={t.accent} />
            <Txt v="title" style={{ textAlign: 'center' }}>
              {done ? 'The well is full again' : 'Recharging your mana'}
            </Txt>
            <Txt v="flavor" style={{ textAlign: 'center', marginTop: -6 }}>
              {done ? '30 minutes of unlimited scrying, starting now.' : 'Sit tight. Thirty minutes of free scans on the other side.'}
            </Txt>
            <View style={{ alignSelf: 'stretch', marginTop: 4 }}>
              {done ? <Btn title="Back to the pile" kind="gold" onPress={onReward} /> : <Btn title="Skip ads forever with Pro" kind="ghost" onPress={onGoPro} />}
            </View>
          </View>
        </View>
      </Backdrop>
    </Modal>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: 24, paddingTop: 56, paddingBottom: 40, justifyContent: 'space-between' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tag: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 2 },
  track: { height: 2, marginTop: 12, overflow: 'hidden' },
  adBox: { width: '100%', aspectRatio: 1.6, borderWidth: 1, borderStyle: 'dashed', borderRadius: 4, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
