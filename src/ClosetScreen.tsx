import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { pickAndImport } from './addPieces';
import { CATEGORIES, EXTRA_CATEGORIES, groupByCategory, outfitToParams } from './categories';
import { ChoiceSheet } from './ChoiceSheet';
import { ClothingSlot } from './ClothingSlot';
import { chooseImageSource, confirmRemove as confirmRemoveDialog, notify } from './dialogs';
import { ExtraSlot } from './ExtraSlot';
import { Orb } from './Orb';
import { logOutfitToday, saveToLookbook } from './outfits';
import { colors } from './retro';
import { Shell } from './Shell';
import { Category, Outfit, Piece, deleteImage, loadPieces, savePieces } from './storage';

const isWeb = Platform.OS === 'web';

/** Haptics only exist on the phone. */
const haptics = {
  impact: () => !isWeb && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  success: () => !isWeb && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
};

const REQUIRED = CATEGORIES.filter((c) => c.required);
const noneBusy = Object.fromEntries(CATEGORIES.map((c) => [c.key, null])) as Record<Category, string | null>;

export function ClosetScreen() {
  const [pieces, setPieces] = useState<Piece[]>([]);
  // Which piece each circle shows. For the optional extras, -1 means "none".
  const [indices, setIndices] = useState<Record<Category, number>>({
    top: 0,
    bottom: 0,
    outerwear: 0,
    shoes: 0,
    accessory: 0,
  });

  // Opened from the lookbook or suggestions (/?top=…&bottom=…&shoes=…): show that outfit.
  const params = useLocalSearchParams<Partial<Record<Category, string>>>();
  // one string so the reload below re-runs only when the requested outfit actually changes
  const wanted = CATEGORIES.map((c) => params[c.key] ?? '').join('|');

  // Re-read the saved closet every time this page comes into view, so pieces added or removed
  // on any other page always show up here. If a combo was passed in, jump to it once loaded.
  useFocusEffect(
    useCallback(() => {
      loadPieces().then((loaded) => {
        setPieces(loaded);
        const ids = wanted.split('|');
        if (!ids[0] && !ids[1]) return;
        const groups = groupByCategory(loaded);
        setIndices((prev) => {
          const next = { ...prev };
          for (const c of CATEGORIES) {
            const want = ids[CATEGORIES.indexOf(c)];
            const i = groups[c.key].findIndex((p) => p.id === want);
            if (i >= 0) next[c.key] = i;
            else if (!c.required) next[c.key] = -1; // this outfit doesn't include one
          }
          return next;
        });
        router.setParams({
          top: undefined,
          bottom: undefined,
          outerwear: undefined,
          shoes: undefined,
          accessory: undefined,
        });
      });
    }, [wanted]),
  );

  const byCategory = useMemo(() => groupByCategory(pieces), [pieces]);

  const updatePieces = (next: Piece[]) => {
    setPieces(next);
    savePieces(next).catch(() => notify('Could not save your closet'));
  };

  // "cutting out..." status shown on a circle while its new photos are being processed
  const [busy, setBusy] = useState<Record<Category, string | null>>(noneBusy);

  const setIndex = (category: Category, index: number) => setIndices((prev) => ({ ...prev, [category]: index }));

  async function pickImages(category: Category, source: 'camera' | 'library') {
    try {
      const added = await pickAndImport(category, source, (status) =>
        setBusy((prev) => ({ ...prev, [category]: status })),
      );
      if (!added.length) return;
      updatePieces([...pieces, ...added]);
      setIndex(category, byCategory[category].length + added.length - 1); // show the newest piece
      haptics.success();
    } catch {
      notify('Could not add that photo');
    }
  }

  function confirmRemove(piece: Piece) {
    haptics.impact();
    confirmRemoveDialog(() => {
      deleteImage(piece);
      const remaining = byCategory[piece.category].length - 1;
      const optional = !CATEGORIES.find((c) => c.key === piece.category)!.required;
      setIndex(
        piece.category,
        optional && remaining === 0 ? -1 : Math.min(indices[piece.category], Math.max(0, remaining - 1)),
      );
      updatePieces(pieces.filter((p) => p.id !== piece.id));
    });
  }

  function shuffle() {
    const next = { ...indices };
    let changed = false;
    for (const { key } of REQUIRED) {
      const n = byCategory[key].length;
      if (n < 2) continue;
      // Always land on a different piece than the current one.
      next[key] = (indices[key] + 1 + Math.floor(Math.random() * (n - 1))) % n;
      changed = true;
    }
    // Extras: shoes whenever you have some; outerwear and accessories about half the time.
    for (const { key } of EXTRA_CATEGORIES) {
      const n = byCategory[key].length;
      if (!n) continue;
      next[key] = key !== 'shoes' && Math.random() < 0.5 ? -1 : Math.floor(Math.random() * n);
      changed = true;
    }
    if (!changed) return;
    haptics.impact();
    setIndices(next);
  }

  // Browser only: ←/→ cycles tops, Shift+←/→ cycles bottoms, R shuffles.
  useEffect(() => {
    if (!isWeb) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') return shuffle();
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const category: Category = e.shiftKey ? 'bottom' : 'top';
      const n = byCategory[category].length;
      if (n < 2) return;
      e.preventDefault();
      setIndex(category, (indices[category] + (e.key === 'ArrowLeft' ? -1 : 1) + n) % n);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const canShuffle =
    REQUIRED.some(({ key }) => byCategory[key].length > 1) ||
    EXTRA_CATEGORIES.some(({ key }) => byCategory[key].length > 0);

  // wear.it: log the outfit currently showing as today's outfit on the calendar.
  const current = (c: Category): Piece | undefined =>
    indices[c] < 0 ? undefined : byCategory[c][Math.min(indices[c], byCategory[c].length - 1)];

  /** The outfit currently showing (null until there's a top and a bottom). */
  function currentOutfit(): Outfit | null {
    const top = current('top');
    const bottom = current('bottom');
    if (!top || !bottom) return null;
    const outfit: Outfit = { topId: top.id, bottomId: bottom.id };
    for (const c of EXTRA_CATEGORIES) {
      const p = current(c.key);
      if (p) outfit[c.field] = p.id;
    }
    return outfit;
  }
  const canWear = !!current('top') && !!current('bottom');
  const [justWorn, setJustWorn] = useState(false);
  const wornTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(wornTimer.current), []);

  // wear.it first asks when: today logs it right here; another day hands the outfit to the calendar to pick a date.
  const [askWhen, setAskWhen] = useState(false);

  function planAnotherDay() {
    const outfit = currentOutfit();
    setAskWhen(false);
    if (outfit) router.replace({ pathname: '/calendar', params: { plan: '1', ...outfitToParams(outfit) } });
  }

  async function wearToday() {
    setAskWhen(false);
    const outfit = currentOutfit();
    if (!outfit) return;
    try {
      await logOutfitToday(outfit);
    } catch {
      return notify('Could not log your outfit');
    }
    haptics.success();
    setJustWorn(true);
    clearTimeout(wornTimer.current);
    wornTimer.current = setTimeout(() => setJustWorn(false), 1800);
  }

  // save.it: keep the combo currently showing in the lookbook.
  const [justSaved, setJustSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(savedTimer.current), []);

  async function saveIt() {
    const outfit = currentOutfit();
    if (!outfit) return;
    let added: boolean;
    try {
      added = await saveToLookbook(outfit);
    } catch {
      return notify('Could not save to your saved looks');
    }
    if (!added) return notify('Already in your saved looks', 'This exact outfit is already saved.');
    haptics.success();
    setJustSaved(true);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setJustSaved(false), 1800);
  }

  return (
    <Shell>
      <View style={styles.outfit}>
        {REQUIRED.map(({ key: category, title, singular, ringColor }, i) => (
          <Fragment key={category}>
            {/* shuffle sits in the middle, between tops and bottoms */}
            {i > 0 && (
              <View style={styles.shuffleRow}>
                <Orb
                  size={46}
                  label={justSaved ? 'saved!' : 'save.it'}
                  labelColor={justSaved ? colors.yellow : colors.white}
                  onPress={saveIt}
                  disabled={!canWear}
                  accessibilityLabel="Save this outfit to your saved looks"
                  style={styles.saveOrb}
                />
                <Orb size={62} label="shuffle" onPress={shuffle} disabled={!canShuffle} style={styles.shuffleOrb} />
                <Orb
                  size={46}
                  label={justWorn ? 'worn!' : 'wear.it'}
                  labelColor={justWorn ? colors.yellow : colors.white}
                  onPress={() => setAskWhen(true)}
                  disabled={!canWear}
                  accessibilityLabel="Wear this outfit (today or another day)"
                  style={styles.wearOrb}
                />
              </View>
            )}
            <ClothingSlot
              title={title}
              singular={singular}
              ringColor={ringColor}
              items={byCategory[category]}
              index={Math.min(indices[category], Math.max(0, byCategory[category].length - 1))}
              onIndexChange={(i) => setIndex(category, i)}
              onAdd={() => chooseImageSource(`add a ${singular}`, (source) => pickImages(category, source))}
              onRemove={confirmRemove}
              busyText={busy[category]}
              lowerHeading={category === 'top'}
            />
          </Fragment>
        ))}

        {/* optional extras: a row of small circles under the bottoms */}
        <View style={styles.extras}>
          {EXTRA_CATEGORIES.map(({ key, title, singular, ringColor }) => (
            <ExtraSlot
              key={key}
              title={title}
              singular={singular}
              ringColor={ringColor}
              items={byCategory[key]}
              index={byCategory[key].length ? Math.min(indices[key], byCategory[key].length - 1) : -1}
              onIndexChange={(i) => setIndex(key, i)}
              onAdd={() =>
                chooseImageSource(`add ${/^[aeiou]/.test(singular) ? 'an' : 'a'} ${singular}`, (source) =>
                  pickImages(key, source),
                )
              }
              onRemove={confirmRemove}
              busy={!!busy[key]}
            />
          ))}
        </View>
      </View>
      <ChoiceSheet
        visible={askWhen}
        title="when are you wearing it?"
        choices={[
          { label: 'today', accessibilityLabel: 'Wear it today', onPress: wearToday },
          { label: 'another.day', accessibilityLabel: 'Plan it for another day', onPress: planAnotherDay },
        ]}
        onCancel={() => setAskWhen(false)}
      />
    </Shell>
  );
}

const styles = StyleSheet.create({
  outfit: { flex: 1 },
  // Pushes the bottoms heading down a little; the orb overflows the row slightly so the discs stay big.
  shuffleRow: {
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  // Nudge the orb up toward the tops disc without moving the bottoms heading.
  shuffleOrb: { marginTop: -24 },
  // wear.it sits on the right of the same row, level with shuffle.
  wearOrb: { position: 'absolute', right: 10, top: -10 },
  // save.it mirrors it on the left, a little lower so it clears the browser's "drop" button.
  saveOrb: { position: 'absolute', left: 10, top: 2 },
  extras: { flexDirection: 'row', justifyContent: 'space-evenly', paddingTop: 8 },
});
