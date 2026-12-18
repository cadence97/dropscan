import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, FlatList, Platform, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useStore, costPerCard, FREE_SCANS, levelInfo } from '../store';
import { scanner, tierFor, TIER_META } from '../services/scanner';
import { buzz } from '../services/haptics';
import { dropSound, play } from '../services/sfx';
import { DropTier, ScannedCard } from '../types';
import { alpha, money, RARITY_COLOR, useTheme } from '../theme';
import CardArt from '../components/CardArt';
import Confetti, { AUTO_CONFETTI } from '../components/Confetti';
import DropBanner from '../components/DropBanner';
import RewardGate from '../components/RewardGate';
import { NO_FILL_GRACE_SCANS } from '../config/ads';
import SaveSheet from '../components/SaveSheet';
import AmendSheet from '../components/AmendSheet';
import Orb from '../components/Orb';
import MagicCircle from '../components/MagicCircle';
import RollingNumber from '../components/RollingNumber';
import FloatUp from '../components/FloatUp';
import RarityBurst from '../components/RarityBurst';
import { activeSource, SOURCE } from '../services/priceSources';
import QuestSheet from '../components/QuestSheet';
import { dayKey, questsFor } from '../services/quests';
import { Corner, Rune, Sparkle } from '../components/Runes';
import { Btn, Input, Panel, Sheet, Txt } from '../components/ui';

const { width: SW } = Dimensions.get('window');
const MAX_CARD_W = Math.min(SW * 0.42, 210);
export const RANKS = ['Bulk Digger', 'Box Cracker', 'Binder Keeper', 'Trade Shark', 'Vault Warden', 'Archmage of Bulk'];

export default function ScanScreen({ goPro, active }: { goPro: () => void; active: boolean }) {
  const t = useTheme();
  const st = useStore();
  const { settings, session } = st;
  const [scanning, setScanning] = useState(false);
  const [lastUid, setLastUid] = useState<string | null>(null);
  const [drop, setDrop] = useState<{ tier: DropTier; card: ScannedCard; key: string } | null>(null);
  const [adOpen, setAdOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [amend, setAmend] = useState<ScannedCard | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [questOpen, setQuestOpen] = useState(false);
  const [pops, setPops] = useState<{ id: string; text: string; color: string; big: boolean }[]>([]);
  const [, tick] = useState(0);
  const [perm, requestPerm] = useCameraPermissions();
  const [finderH, setFinderH] = useState(0);
  const [finderW, setFinderW] = useState(0);
  const reveal = useRef(new Animated.Value(0)).current;
  const CARD_W = finderH ? Math.max(90, Math.min(MAX_CARD_W, (finderH - 48) / 1.4)) : MAX_CARD_W;

  const last = session.find((c) => c.uid === lastUid) ?? null;
  const beam = useRef(new Animated.Value(0)).current;
  const cardIn = useRef(new Animated.Value(1)).current;
  const toastA = useRef(new Animated.Value(0)).current;
  const autoRef = useRef(false);
  autoRef.current = settings.autoScan && active;

  useEffect(() => {
    const iv = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (settings.liveCamera && Platform.OS !== 'web' && perm && !perm.granted && perm.canAskAgain) requestPerm();
  }, [settings.liveCamera, perm?.granted]);

  // ---- the ledger ----
  const cpc = costPerCard(settings);
  const value = session.reduce((s, c) => s + (c.priceUsd ?? 0), 0);
  const cost = session.length * cpc;
  const net = value - cost;
  const roi = cost > 0 ? (net / cost) * 100 : 0;
  const drops = session.filter((c) => (c.priceUsd ?? 0) >= settings.dropThreshold).length;
  const lvl = levelInfo(st.xp);

  // ---- quests ----
  const today = dayKey();
  const quests = questsFor(today);
  const counts = st.daily.day === today ? st.daily.counts : null;
  const claimed = st.daily.day === today ? st.daily.claimed : [];
  const ready = quests.filter((q) => counts && counts[q.stat] >= q.goal && !claimed.includes(q.id));
  const doneCount = quests.filter((q) => claimed.includes(q.id)).length;
  const streakLit = st.streak.lastDay === today;
  const readyRef = useRef<string[]>([]);
  useEffect(() => {
    const fresh = ready.find((q) => !readyRef.current.includes(q.id));
    readyRef.current = ready.map((q) => q.id);
    if (fresh) showToast(`Quest ready: ${fresh.title}. Tap quests to claim.`);
  }, [ready.map((q) => q.id).join()]);

  // ---- mana (scan allowance) ----
  const unlimitedLeft = st.unlimitedUntil - Date.now();
  let mana = { text: `${Math.max(0, FREE_SCANS - st.freeUsed)} scans left`, color: t.accent };
  if (settings.premium) mana = { text: 'Pro · no limits', color: t.value };
  else if (unlimitedLeft > 0) {
    const m = Math.floor(unlimitedLeft / 60000);
    const s = Math.floor((unlimitedLeft % 60000) / 1000);
    mana = { text: `Unlimited ${m}:${s.toString().padStart(2, '0')}`, color: t.good };
  } else if (st.freeUsed >= FREE_SCANS) mana = { text: 'Out of mana', color: t.bad };

  const showToast = (msg: string) => {
    setToast(msg);
    toastA.setValue(0);
    Animated.sequence([
      Animated.timing(toastA, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.delay(2000),
      Animated.timing(toastA, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => setToast(null));
  };

  // ---- cast ----
  const doScan = useCallback(async () => {
    if (scanning) return;
    if (useStore.getState().needsAd()) {
      setAdOpen(true);
      return;
    }
    setScanning(true);
    setDrop(null); // next card: clear the last celebration
    buzz('tap');
    play('scan');
    beam.setValue(0);
    const sweep = Animated.loop(
      Animated.sequence([
        Animated.timing(beam, { toValue: 1, duration: 480, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(beam, { toValue: 0, duration: 480, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    sweep.start();
    const s = useStore.getState().settings;
    const [card] = await Promise.all([scanner.scan({ boostDrops: s.boostDrops }), new Promise((r) => setTimeout(r, 720))]);
    sweep.stop();

    const tier = tierFor(card.priceUsd, s.dropThreshold);
    useStore.getState().addScan(card, TIER_META[tier].xp);
    setLastUid(card.uid);
    reveal.setValue(0.55);
    Animated.timing(reveal, { toValue: 0, duration: 420, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    cardIn.setValue(0);
    Animated.spring(cardIn, { toValue: 1, friction: 7, tension: 80, useNativeDriver: true }).start();
    buzz(tier);
    play(dropSound(tier));
    if (tier !== 'bulk') setDrop({ tier, card, key: card.uid });
    const val = card.priceUsd ?? 0;
    setPops((p) => [...p.slice(-3), { id: card.uid, text: `+${money(val)}`, color: tier === 'bulk' ? t.faded : TIER_META[tier].color, big: tier !== 'bulk' }]);
    setScanning(false);
    if (autoRef.current) setTimeout(() => autoRef.current && doScanRef.current(), tier === 'bulk' ? 900 : 2700);
  }, [scanning]);
  const doScanRef = useRef(doScan);
  doScanRef.current = doScan;

  const beamY = beam.interpolate({ inputRange: [0, 1], outputRange: [0, CARD_W * 1.4] });
  const cardScale = cardIn.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] });
  const cardRot = cardIn.interpolate({ inputRange: [0, 1], outputRange: ['80deg', '0deg'] });
  const cardOp = cardIn.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] });

  const lastTier = last ? tierFor(last.priceUsd, settings.dropThreshold) : 'bulk';
  const showCamera = active && settings.liveCamera && Platform.OS !== 'web' && perm?.granted;
  const confettiKind = drop ? (settings.confetti === 'auto' ? AUTO_CONFETTI[drop.tier] : settings.confetti) : 'mana';

  return (
    <View style={{ flex: 1 }}>
      {/* masthead */}
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            <Txt v="display" style={{ fontSize: 24 }}>
              Drop
            </Txt>
            <Txt v="display" style={{ fontSize: 24 }} color={t.accent}>
              Scan
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
            <Txt v="label" color={t.value}>
              LV {lvl.level}
            </Txt>
            <View style={{ width: 64, height: 3, backgroundColor: t.line }}>
              <View style={{ height: 3, width: `${lvl.pct * 100}%`, backgroundColor: t.value }} />
            </View>
            <Txt v="flavor" style={{ fontSize: 12 }}>
              {RANKS[Math.min(RANKS.length - 1, Math.floor((lvl.level - 1) / 3))]}
            </Txt>
          </View>
        </View>
        <View style={[s.mana, { borderColor: alpha(mana.color, 0.7) }]}>
          <View style={[s.vial, { backgroundColor: mana.color }]} />
          <Txt v="bodyBold" color={mana.color} style={{ fontSize: 13 }}>
            {mana.text}
          </Txt>
        </View>
      </View>

      {/* streak + quests */}
      <Pressable onPress={() => setQuestOpen(true)} style={[s.questRow, { borderColor: ready.length ? t.value : t.line }]}>
        <Rune name="kenaz" size={16} color={streakLit ? t.accent : t.dim} glow={streakLit ? t.accent : undefined} />
        <Txt v="bodyBold" color={streakLit ? t.ink : t.faded} style={{ fontSize: 13 }}>
          {st.streak.count ? `${st.streak.count}-day streak` : 'Start a streak'}
        </Txt>
        <View style={{ flex: 1 }} />
        {ready.length ? (
          <Txt v="label" color={t.value}>
            {ready.length} TO CLAIM ›
          </Txt>
        ) : (
          <Txt v="label">QUESTS {doneCount}/3 ›</Txt>
        )}
      </Pressable>

      {/* ledger */}
      <View>
      <Panel wrap={{ marginHorizontal: 14, marginTop: 8 }} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }} onPress={() => setBulkOpen(true)}>
        <View style={{ flex: 1 }}>
          <Txt v="label">NET THIS PILE</Txt>
          <RollingNumber value={net} format={(n) => `${n >= 0 ? '+' : ''}${money(n)}`} color={net >= 0 ? t.good : t.bad} style={{ fontSize: 30, lineHeight: 34 }} />
          <Txt v="small">
            {session.length} {session.length === 1 ? 'card' : 'cards'} · {drops} {drops === 1 ? 'drop' : 'drops'} · {activeSource() === 'auto' ? 'Auto prices' : SOURCE[activeSource() as Exclude<typeof settings.priceSource, 'auto'>].name}
          </Txt>
        </View>
        <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: t.line, marginHorizontal: 12 }} />
        <View style={{ minWidth: 110, gap: 3 }}>
          <LedgerLine k="Pulled" v={<RollingNumber v="bodyBold" value={value} format={(n) => money(n)} color={t.value} />} />
          <LedgerLine k="Paid" v={money(cost)} />
          <LedgerLine k="Return" v={cost > 0 ? `${roi >= 0 ? '+' : ''}${roi.toFixed(0)}%` : '—'} c={roi >= 0 ? t.good : t.bad} />
        </View>
      </Panel>
      {pops.map((p) => (
        <FloatUp key={p.id} text={p.text} color={p.color} big={p.big} onDone={() => setPops((x) => x.filter((y) => y.id !== p.id))} />
      ))}
      </View>

      {/* scrying window */}
      <View style={[s.finder, { borderColor: t.line }]} onLayout={(e) => {
          setFinderH(e.nativeEvent.layout.height);
          setFinderW(e.nativeEvent.layout.width);
        }}>
        {showCamera ? (
          <CameraView style={StyleSheet.absoluteFill} facing="back" />
        ) : (
          <LinearGradient colors={[alpha(t.orb[2], 0.9), t.bg, alpha(t.orb[2], 0.6)]} style={StyleSheet.absoluteFill} />
        )}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#00000059' }]} />
        {finderH ? <MagicCircle t={t} size={Math.min(finderW * 0.98, finderH * 1.08)} active={scanning} /> : null}
        <View style={{ width: CARD_W + 30, height: CARD_W * 1.4 + 30, alignItems: 'center', justifyContent: 'center' }}>
          <View style={[s.corner, { top: 0, left: 0 }]}>
            <Corner color={scanning ? t.good : t.accent} />
          </View>
          <View style={[s.corner, { top: 0, right: 0, transform: [{ rotate: '90deg' }] }]}>
            <Corner color={scanning ? t.good : t.accent} />
          </View>
          <View style={[s.corner, { bottom: 0, right: 0, transform: [{ rotate: '180deg' }] }]}>
            <Corner color={scanning ? t.good : t.accent} />
          </View>
          <View style={[s.corner, { bottom: 0, left: 0, transform: [{ rotate: '270deg' }] }]}>
            <Corner color={scanning ? t.good : t.accent} />
          </View>

          {last && !scanning && lastTier !== 'bulk' ? <RarityBurst key={'rb' + last.uid} color={TIER_META[lastTier].color} size={CARD_W * 2.2} strength={lastTier === 'jackpot' ? 2 : 1} /> : null}
          {last && !scanning ? (
            <Animated.View style={{ opacity: cardOp, transform: [{ perspective: 900 }, { scale: cardScale }, { rotateY: cardRot }] }}>
              <CardArt card={last} width={CARD_W} zoomable glow={lastTier !== 'bulk' ? TIER_META[lastTier].color : undefined} />
            </Animated.View>
          ) : !scanning ? (
            <View style={{ alignItems: 'center', paddingHorizontal: 18 }}>
              <Rune name="algiz" size={34} color={t.dim} />
              <Txt v="flavor" style={{ textAlign: 'center', marginTop: 10 }}>
                Hold a card still inside the frame, then touch the orb.
              </Txt>
            </View>
          ) : null}
          {scanning && (
            <Animated.View style={[s.beam, { transform: [{ translateY: beamY }] }]}>
              <LinearGradient colors={['transparent', alpha(t.accent, 0.5), t.orb[0], alpha(t.accent, 0.5), 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
            </Animated.View>
          )}
        </View>
        {/* reveal flash */}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: t.orb[0], opacity: reveal }]} />
        {scanning && (
          <Txt v="label" color={t.accent} style={s.reading}>
            READING THE CARD…
          </Txt>
        )}
      </View>

      {/* the reading */}
      <View style={s.result}>
        {last ? (
          <>
            <View style={{ flex: 1 }}>
              <Txt v="title" numberOfLines={1} style={{ fontSize: 19 }}>
                {last.name}
              </Txt>
              <Txt v="small" numberOfLines={1} style={{ marginTop: 1 }}>
                {last.setName} · {last.setCode} #{last.collectorNumber}
                {last.condition && last.condition !== 'NM' ? ` · ${last.condition}` : ''}
              </Txt>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, alignItems: 'center' }}>
                <View style={[s.tag, { borderColor: RARITY_COLOR[last.rarity] }]}>
                  <Txt v="label" color={RARITY_COLOR[last.rarity]} style={{ fontSize: 9 }}>
                    {last.rarity.toUpperCase()}
                  </Txt>
                </View>
                <Pressable onPress={() => st.toggleFoil(last.uid)} style={[s.tag, { borderColor: last.foil ? t.accent : t.line, flexDirection: 'row', gap: 4, alignItems: 'center' }]}>
                  {last.foil ? <Sparkle size={9} color={t.accent} /> : null}
                  <Txt v="label" color={last.foil ? t.accent : t.faded} style={{ fontSize: 9 }}>
                    {last.foil ? 'FOIL' : 'NON-FOIL'}
                  </Txt>
                </Pressable>
                <Pressable onPress={() => setAmend(last)} hitSlop={8}>
                  <Txt v="small" color={t.accent} style={{ textDecorationLine: 'underline' }}>
                    wrong card?
                  </Txt>
                </Pressable>
              </View>
            </View>
            <RollingNumber key={last.uid} from={0} value={last.priceUsd ?? 0} format={(n) => (last.priceUsd == null ? '—' : money(n))} style={{ fontSize: 28, marginLeft: 10 }} color={lastTier === 'bulk' ? t.ink : TIER_META[lastTier].color} duration={lastTier === 'bulk' ? 300 : 900} />
          </>
        ) : (
          <Txt v="flavor">The pile awaits. First scan is always the hardest.</Txt>
        )}
      </View>

      {/* controls: auto · orb · file */}
      <View style={s.controls}>
        <Pressable onPress={() => st.setSettings({ autoScan: !settings.autoScan })} style={[s.side, { borderColor: settings.autoScan ? t.good : t.line }]}>
          <Rune name="sowilo" size={20} color={settings.autoScan ? t.good : t.faded} />
          <Txt v="label" color={settings.autoScan ? t.good : t.faded} style={{ fontSize: 9, marginTop: 2 }}>
            {settings.autoScan ? 'AUTO ON' : 'AUTO'}
          </Txt>
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Orb t={t} size={124} casting={scanning} onPress={doScan} />
          <Txt v="label" color={scanning ? t.accent : t.faded} style={{ fontSize: 9, marginTop: -8 }}>
            {scanning ? 'READING…' : 'TOUCH TO SCAN'}
          </Txt>
        </View>
        <Pressable onPress={() => session.length && setSaveOpen(true)} style={[s.side, { borderColor: t.line, opacity: session.length ? 1 : 0.4 }]}>
          <Rune name="othala" size={20} color={t.faded} />
          <Txt v="label" color={t.faded} style={{ fontSize: 9, marginTop: 2 }}>
            FILE {session.length || ''}
          </Txt>
        </Pressable>
      </View>

      {/* the pile */}
      <View style={{ height: 92 }}>
      {session.length > 0 ? (
        <FlatList
          horizontal
          style={{ flexGrow: 0 }}
          data={session.slice(0, 40)}
          keyExtractor={(c) => c.uid}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 14, gap: 7, paddingTop: 4 }}
          renderItem={({ item }) => {
            const tr = tierFor(item.priceUsd, settings.dropThreshold);
            return (
              <Pressable onPress={() => setLastUid(item.uid)} onLongPress={() => setAmend(item)}>
                <CardArt card={item} width={38} glow={tr !== 'bulk' ? TIER_META[tr].color : undefined} />
                <Txt v="small" style={{ fontSize: 9, textAlign: 'center', marginTop: 2 }} color={tr !== 'bulk' ? TIER_META[tr].color : t.dim}>
                  {money(item.priceUsd)}
                </Txt>
              </Pressable>
            );
          }}
        />
      ) : (
        <Txt v="small" style={{ textAlign: 'center', marginTop: 18 }}>
          Your pile shows up here. Long-press a card to fix it.
        </Txt>
      )}
      </View>

      {/* overlays */}
      {drop && (
        <>
          <Confetti key={'c' + drop.key} kind={confettiKind} t={t} intensity={drop.tier === 'jackpot' ? 1.6 : drop.tier === 'legendary' ? 1.25 : 1} />
          <DropBanner key={'b' + drop.key} tier={drop.tier} card={drop.card} onDone={() => setDrop(null)} />
        </>
      )}
      {toast && (
        <Animated.View pointerEvents="none" style={[s.toast, { backgroundColor: t.panel, borderColor: t.accent, opacity: toastA, transform: [{ translateY: toastA.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
          <Txt v="bodyBold">{toast}</Txt>
        </Animated.View>
      )}

      <RewardGate
        visible={adOpen}
        onReward={() => {
          st.grantUnlimited();
          setAdOpen(false);
          play('mana');
          buzz('rare');
        }}
        onGrace={() => {
          st.grantGrace(NO_FILL_GRACE_SCANS);
          setAdOpen(false);
          showToast(`${NO_FILL_GRACE_SCANS} scans added`);
        }}
        onGoPro={() => {
          setAdOpen(false);
          goPro();
        }}
        onClose={() => setAdOpen(false)}
      />
      <QuestSheet visible={questOpen} onClose={() => setQuestOpen(false)} onClaimed={showToast} />
      <BulkSheet visible={bulkOpen} onClose={() => setBulkOpen(false)} />
      <SaveSheet
        visible={saveOpen}
        cards={session}
        onClose={() => setSaveOpen(false)}
        onSaved={(names) => {
          setSaveOpen(false);
          showToast(`${session.length} cards filed into ${names.join(', ')}`);
          st.clearSession();
          setLastUid(null);
        }}
      />
      <AmendSheet
        card={amend}
        onClose={() => setAmend(null)}
        onDiscard={() => {
          if (amend) st.removeScan(amend.uid);
          setAmend(null);
        }}
        onSave={(c) => {
          st.updateScan(c.uid, c);
          setAmend(null);
          showToast('Fixed. Ledger updated.');
        }}
      />
    </View>
  );
}

function LedgerLine({ k, v, c }: { k: string; v: React.ReactNode; c?: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
      <Txt v="small" style={{ fontSize: 13 }} color={t.faded}>
        {k}
      </Txt>
      {typeof v === 'string' ? (
        <Txt v="bodyBold" color={c ?? t.ink}>
          {v}
        </Txt>
      ) : (
        v
      )}
    </View>
  );
}

function BulkSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const t = useTheme();
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const clearSession = useStore((s) => s.clearSession);
  const [paid, setPaid] = useState('');
  const [count, setCount] = useState('');
  const [thr, setThr] = useState('');
  useEffect(() => {
    if (visible) {
      setPaid(String(settings.bulkPaid));
      setCount(String(settings.bulkCount));
      setThr(String(settings.dropThreshold));
    }
  }, [visible]);
  const p = parseFloat(paid) || 0;
  const n = parseInt(count) || 0;
  const save = () => {
    setSettings({ bulkPaid: p, bulkCount: n, dropThreshold: parseFloat(thr) || 1 });
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="What did the lot cost?">
      <Txt v="flavor" style={{ marginTop: -8, marginBottom: 14 }}>
        Enter what you paid and roughly how many cards were in it. Every scan gets charged its share.
      </Txt>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Input label="Paid ($)" keyboardType="decimal-pad" value={paid} onChangeText={setPaid} />
        </View>
        <View style={{ flex: 1 }}>
          <Input label="Cards in lot" keyboardType="number-pad" value={count} onChangeText={setCount} />
        </View>
      </View>
      <Txt v="bodyBold" color={t.value} style={{ marginBottom: 14 }}>
        That's {money(n ? p / n : 0, 3)} a card.
      </Txt>
      <Input label="Call it a drop when a card is worth ($)" keyboardType="decimal-pad" value={thr} onChangeText={setThr} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn
          title="New pile"
          kind="ghost"
          style={{ flex: 1 }}
          onPress={() => {
            clearSession();
            save();
          }}
        />
        <Btn title="Save" style={{ flex: 1 }} onPress={save} />
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 4 },
  questRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 14, marginTop: 8, borderWidth: 1, borderRadius: 4, paddingHorizontal: 10, paddingVertical: 6 },
  mana: { flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderRadius: 3, paddingHorizontal: 10, paddingVertical: 6 },
  vial: { width: 6, height: 12, borderRadius: 3 },
  finder: { flex: 1, marginHorizontal: 14, marginTop: 10, borderRadius: 8, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, minHeight: 190 },
  corner: { position: 'absolute', width: 30, height: 30 },
  beam: { position: 'absolute', top: 15, left: 8, right: 8, height: 4 },
  reading: { position: 'absolute', bottom: 10, letterSpacing: 3 },
  result: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 10, height: 82 },
  tag: { borderWidth: 1, borderRadius: 2, paddingHorizontal: 6, paddingVertical: 2 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', marginTop: -4 },
  side: { width: 70, height: 54, borderRadius: 4, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', alignSelf: 'center', top: 70, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 4, borderWidth: 1, maxWidth: '88%' },
});
