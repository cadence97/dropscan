import React, { useMemo, useRef, useState } from 'react';
import { Alert, Animated, FlatList, Platform, Pressable, ScrollView, View } from 'react-native';
import { useStore } from '../store';
import { Collection, ScannedCard } from '../types';
import { money, RARITY_COLOR, useTheme } from '../theme';
import CardArt from '../components/CardArt';
import { Sparkle } from '../components/Runes';
import { Btn, Chip, Empty, Input, Panel, ScreenHeader, Sheet, Txt } from '../components/ui';
import { groupCards, shareText, toCSV, toDeckList } from '../services/exporter';
import Binder from '../components/Binder';
import SetTracker from '../components/SetTracker';
import Risers from '../components/Risers';

type Seg = 'piles' | 'sets' | 'risers';

const collValue = (c: Collection) => c.cards.reduce((s, x) => s + (x.priceUsd ?? 0), 0);

export function confirmDo(title: string, onYes: () => void, yes = 'Delete') {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    if (window.confirm(title)) onYes();
  } else Alert.alert(title, undefined, [{ text: 'Cancel', style: 'cancel' }, { text: yes, style: 'destructive', onPress: onYes }]);
}

export default function CollectionsScreen() {
  const t = useTheme();
  const collections = useStore((s) => s.collections);
  const createCollection = useStore((s) => s.createCollection);
  const [openId, setOpenId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [name, setName] = useState('');
  const [seg, setSeg] = useState<Seg>('piles');
  const unseen = useStore((s) => s.alerts.filter((a) => !a.seen).length);
  const [toast, setToast] = useState<string | null>(null);
  const toastA = useRef(new Animated.Value(0)).current;
  const showToast = (m: string) => {
    setToast(m);
    toastA.setValue(0);
    Animated.sequence([Animated.timing(toastA, { toValue: 1, duration: 200, useNativeDriver: true }), Animated.delay(1900), Animated.timing(toastA, { toValue: 0, duration: 300, useNativeDriver: true })]).start(() => setToast(null));
  };

  const total = collections.reduce((s, c) => s + collValue(c), 0);
  const count = collections.reduce((s, c) => s + c.cards.length, 0);
  const open = collections.find((c) => c.id === openId);
  if (open) return <CollectionDetail col={open} onBack={() => setOpenId(null)} />;

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="The Hoard" flavor={count ? `${count} cards, about ${money(total)} all told.` : 'Your collection. Every pile you keep lives here.'} right={seg === 'piles' ? <Btn title="New" kind="ghost" onPress={() => setNewOpen(true)} /> : undefined} />
      <View style={{ flexDirection: 'row', paddingHorizontal: 14, marginBottom: 10 }}>
        <Chip label="Piles" active={seg === 'piles'} onPress={() => setSeg('piles')} />
        <Chip label="Sets" active={seg === 'sets'} onPress={() => setSeg('sets')} />
        <Chip label={unseen ? `Risers · ${unseen} new` : 'Risers'} active={seg === 'risers'} color={unseen ? t.good : undefined} onPress={() => setSeg('risers')} />
      </View>
      {seg === 'sets' && <SetTracker />}
      {seg === 'risers' && <Risers onToast={showToast} />}
      {seg === 'piles' && (
      <FlatList
        data={collections}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ padding: 14, paddingTop: 4, gap: 10 }}
        ListEmptyComponent={<Empty rune="othala" title="Nothing hoarded yet" text="Scan a few cards, hit File, and give your first pile a name." />}
        renderItem={({ item }) => {
          const top = [...item.cards].sort((a, b) => (b.priceUsd ?? 0) - (a.priceUsd ?? 0)).slice(0, 3);
          return (
            <Panel onPress={() => setOpenId(item.id)} edge={item.color} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Txt v="title">{item.name}</Txt>
                <Txt v="small" style={{ marginTop: 3, fontSize: 13 }}>
                  {item.cards.length} cards · <Txt v="bodyBold" color={t.value} style={{ fontSize: 13 }}>{money(collValue(item))}</Txt>
                </Txt>
                {top[0] ? (
                  <Txt v="flavor" style={{ fontSize: 12, marginTop: 2 }} numberOfLines={1}>
                    Best: {top[0].name}
                  </Txt>
                ) : null}
              </View>
              <View style={{ flexDirection: 'row' }}>
                {top.map((c, i) => (
                  <CardArt key={c.uid} card={c} width={36} style={{ marginLeft: i ? -14 : 0, transform: [{ rotate: `${(i - 1) * 7}deg` }] }} />
                ))}
              </View>
            </Panel>
          );
        }}
      />
      )}
      {toast && (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center', bottom: 24, opacity: toastA, backgroundColor: t.panel, borderColor: t.accent, borderWidth: 1, borderRadius: 4, paddingHorizontal: 14, paddingVertical: 9 }}>
          <Txt v="bodyBold">{toast}</Txt>
        </Animated.View>
      )}
      <Sheet visible={newOpen} onClose={() => setNewOpen(false)} title="Name the pile">
        <Input placeholder="Trade binder, Commander staples, Sell box…" value={name} onChangeText={setName} autoFocus />
        <Btn
          title="Create"
          onPress={() => {
            createCollection(name);
            setName('');
            setNewOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
}

type Sort = 'value' | 'name' | 'recent';

function CollectionDetail({ col, onBack }: { col: Collection; onBack: () => void }) {
  const t = useTheme();
  const remove = useStore((s) => s.removeFromCollection);
  const del = useStore((s) => s.deleteCollection);
  const rename = useStore((s) => s.renameCollection);
  const [sort, setSort] = useState<Sort>('value');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<ScannedCard | null>(null);
  const [menu, setMenu] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(col.name);
  const [view, setView] = useState<'grid' | 'binder'>('grid');

  const cards = useMemo(() => {
    let list = col.cards.filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()));
    if (sort === 'value') list = [...list].sort((a, b) => (b.priceUsd ?? 0) - (a.priceUsd ?? 0));
    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [col.cards, sort, q]);

  const foils = col.cards.filter((c) => c.foil).length;
  const rares = col.cards.filter((c) => c.rarity === 'rare' || c.rarity === 'mythic').length;

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader
        back={{ label: 'Hoard', onPress: onBack }}
        title={col.name}
        flavor={`${col.cards.length} cards · ${money(collValue(col))} · ${rares} rare or better · ${foils} foil`}
        right={<Btn title="···" kind="ghost" onPress={() => setMenu(true)} />}
      />
      <View style={{ paddingHorizontal: 14 }}>
        <Input placeholder="Find a card in here" value={q} onChangeText={setQ} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10, flexGrow: 0 }}>
          <Chip label="Grid" active={view === 'grid'} onPress={() => setView('grid')} />
          <Chip label="Binder" active={view === 'binder'} onPress={() => setView('binder')} />
          <View style={{ width: 1, backgroundColor: t.line, marginRight: 8 }} />
          {(['value', 'name', 'recent'] as Sort[]).map((k) => (
            <Chip key={k} label={k === 'value' ? 'Most valuable' : k === 'name' ? 'A to Z' : 'Newest'} active={sort === k} onPress={() => setSort(k)} />
          ))}
        </ScrollView>
      </View>
      {view === 'binder' ? (
        <Binder cards={cards} onPick={setSel} />
      ) : (
      <FlatList
        data={cards}
        numColumns={3}
        keyExtractor={(c) => c.uid}
        contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: 24 }}
        columnWrapperStyle={{ gap: 6 }}
        initialNumToRender={18}
        ListEmptyComponent={<Empty rune="othala" title="Empty pile" text="Filed scans land here." />}
        renderItem={({ item }) => (
          <Pressable onPress={() => setSel(item)} style={{ flex: 1 / 3, marginBottom: 12, alignItems: 'center' }}>
            <CardArt card={item} width={104} />
            <Txt v="bodyBold" style={{ fontSize: 12, marginTop: 4 }} numberOfLines={1}>
              {item.name}
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Txt v="small" color={t.value}>
                {money(item.priceUsd)}
              </Txt>
              {item.foil ? <Sparkle size={9} color={t.accent} /> : null}
            </View>
          </Pressable>
        )}
      />
      )}

      <Sheet visible={!!sel} onClose={() => setSel(null)}>
        {sel && (
          <View style={{ alignItems: 'center' }}>
            <CardArt card={sel} width={200} zoomable />
            <Txt v="title" style={{ marginTop: 14, fontSize: 20 }}>
              {sel.name}
            </Txt>
            <Txt v="small" style={{ marginTop: 4 }}>
              {sel.setName} ({sel.setCode}) #{sel.collectorNumber}
            </Txt>
            <Txt v="label" color={RARITY_COLOR[sel.rarity]} style={{ marginTop: 8 }}>
              {sel.rarity.toUpperCase()} · {sel.foil ? 'FOIL' : 'NON-FOIL'} · {sel.condition ?? 'NM'} · {money(sel.priceUsd)}
            </Txt>
            <Btn
              title="Take it out of this pile"
              kind="ghost"
              style={{ marginTop: 18, alignSelf: 'stretch' }}
              onPress={() => {
                remove(col.id, sel.uid);
                setSel(null);
              }}
            />
          </View>
        )}
      </Sheet>

      <Sheet visible={menu} onClose={() => setMenu(false)} title={col.name}>
        <View style={{ gap: 10 }}>
          <Btn title="Export list (Moxfield / ManaBox)" kind="ghost" onPress={() => { setMenu(false); shareText(col.name, toDeckList(groupCards(col.cards))); }} />
          <Btn title="Export CSV" kind="ghost" onPress={() => { setMenu(false); shareText(col.name, toCSV(col.cards)); }} />
          <Btn title="Rename" kind="ghost" onPress={() => { setMenu(false); setRenaming(true); }} />
          <Btn title="Delete pile" kind="danger" onPress={() => { setMenu(false); confirmDo(`Delete "${col.name}"?`, () => { del(col.id); onBack(); }); }} />
        </View>
      </Sheet>

      <Sheet visible={renaming} onClose={() => setRenaming(false)} title="Rename">
        <Input value={newName} onChangeText={setNewName} autoFocus />
        <Btn
          title="Save"
          onPress={() => {
            rename(col.id, newName.trim() || col.name);
            setRenaming(false);
          }}
        />
      </Sheet>
    </View>
  );
}
