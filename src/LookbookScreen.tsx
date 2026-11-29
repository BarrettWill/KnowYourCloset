import { useCallback, useMemo, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';

import { shortDate, dateKey } from './dates';
import { confirmDestructive, notify } from './dialogs';
import { EXTRA_CATEGORIES, outfitIds, outfitToParams } from './categories';
import { timesWornTogether } from './outfits';
import { colors, fonts, hardShadow } from './retro';
import { Shell } from './Shell';
import { Look, OutfitLog, Piece, loadLooks, loadOutfitLog, loadPieces, saveLooks, uriFor } from './storage';
import { WelcomeBox } from './WelcomeBox';

const isWeb = Platform.OS === 'web';

/** Saved outfit combos, shown like a 90s portfolio page: top-over-bottom portraits with a caption. */
export function LookbookScreen() {
  const [looks, setLooks] = useState<Look[]>([]);
  const [pieces, setPieces] = useState<Map<string, Piece>>(new Map());
  const [log, setLog] = useState<OutfitLog>({});

  // Re-read everything whenever the page comes into view (looks are saved from other pages).
  useFocusEffect(
    useCallback(() => {
      Promise.all([loadLooks(), loadPieces(), loadOutfitLog()]).then(([l, p, o]) => {
        setLooks(l);
        setPieces(new Map(p.map((piece) => [piece.id, piece])));
        setLog(o);
      });
    }, []),
  );

  // Oldest look is look.01, so numbers don't shift when you save a new one.
  const numbered = useMemo(() => {
    const byAge = [...looks].sort((a, b) => a.savedAt - b.savedAt);
    return new Map(byAge.map((l, i) => [l.id, i + 1]));
  }, [looks]);

  function open(look: Look) {
    const ids = outfitIds(look);
    if (!ids.every((id) => pieces.has(id))) {
      return notify('Piece missing', 'Part of this look was removed from your closet.');
    }
    if (ids.some((id) => pieces.get(id)?.archived)) {
      return notify('Piece passed on', 'Part of this look was donated or sold. Restore it on the cleanout page to wear this look again.');
    }
    router.replace({ pathname: '/', params: outfitToParams(look) });
  }

  function remove(look: Look) {
    if (!isWeb) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    confirmDestructive(`Remove look.${pad(numbered.get(look.id) ?? 0)} from your saved looks?`, 'Remove Look', () => {
      const next = looks.filter((l) => l.id !== look.id);
      setLooks(next);
      saveLooks(next).catch(() => notify('Could not update your saved looks'));
    });
  }

  return (
    <Shell wide>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* "your.saved.looks ———— 4" heading */}
        <View style={styles.head}>
          <Text style={styles.headTitle}>your.saved.looks</Text>
          <View style={styles.rule} />
          <Text style={styles.count}>{looks.length}</Text>
        </View>

        {looks.length === 0 ? (
          <WelcomeBox
            lead="no saved looks "
            highlight="yet"
            body="find a combo you love in the outfit builder and press save.it. it'll be kept here so you can pull it up again any time."
            style={styles.empty}
          />
        ) : (
          <>
            <View style={styles.grid}>
              {looks.map((look) => {
                const top = pieces.get(look.topId);
                const bottom = pieces.get(look.bottomId);
                const together = timesWornTogether(log, look);
                const n = numbered.get(look.id) ?? 0;
                return (
                  <Pressable
                    key={look.id}
                    onPress={() => open(look)}
                    onLongPress={() => remove(look)}
                    delayLongPress={350}
                    accessibilityRole="button"
                    accessibilityLabel={`look ${n}, worn together ${together} ${together === 1 ? 'time' : 'times'}`}
                    accessibilityHint="Opens it in the outfit builder. Hold to remove."
                    style={({ pressed }) => [styles.card, { transform: [{ scale: pressed ? 0.95 : 1 }] }]}
                  >
                    <MiniDisc piece={top} ringColor={colors.fiPink} />
                    <MiniDisc piece={bottom} ringColor={colors.fiOrange} style={styles.lower} />
                    {/* extras as a row of little discs */}
                    {EXTRA_CATEGORIES.some((c) => look[c.field]) && (
                      <View style={styles.extras}>
                        {EXTRA_CATEGORIES.filter((c) => look[c.field]).map((c) => (
                          <MiniDisc key={c.key} piece={pieces.get(look[c.field]!)} ringColor={c.ringColor} size={40} />
                        ))}
                      </View>
                    )}
                    <Text style={[styles.lookTitle, hardShadow]}>look.{pad(n)}</Text>
                    <View style={styles.captionRow}>
                      <Text style={styles.caption}>worn together: </Text>
                      <Text style={styles.number}>{together}</Text>
                    </View>
                    <Text style={styles.saved}>saved {shortDate(dateKey(new Date(look.savedAt)))}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.hint}>
              tap a look to open it in the outfit builder{'\n'}
              {isWeb ? 'press and hold' : 'hold'} a look to remove it
            </Text>
          </>
        )}
      </ScrollView>
    </Shell>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Small ringed portrait, like the outfit builder's circles. */
function MiniDisc({
  piece,
  ringColor,
  style,
  size = 96,
}: {
  piece: Piece | undefined;
  ringColor: string;
  style?: object;
  size?: number;
}) {
  return (
    <View style={[styles.discOuter, { width: size, height: size, borderRadius: size / 2 }, style]}>
      <View style={[styles.discInner, { borderRadius: size / 2, borderColor: ringColor }]}>
        {piece ? (
          <Image
            source={{ uri: uriFor(piece) }}
            style={{ width: size * 0.74, height: size * 0.74 }}
            contentFit="contain"
          />
        ) : (
          <Text style={[styles.gone, size < 60 && { fontSize: 8 }]}>removed</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 20 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, marginTop: 4, marginBottom: 14 },
  headTitle: { fontFamily: fonts.thin, fontSize: 20, letterSpacing: 3, color: colors.white },
  rule: { flex: 1, height: 1.5, backgroundColor: colors.gold, marginHorizontal: 10, marginTop: -2 },
  count: {
    fontFamily: fonts.regular,
    fontSize: 14,
    letterSpacing: 3,
    color: colors.gold,
    fontVariant: ['tabular-nums'],
  },
  empty: { alignSelf: 'center', width: '100%', maxWidth: 340, marginTop: 10 },
  // centred with a fixed gap, so a half-full last row doesn't spread its cards across the page
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, rowGap: 22 },
  card: { width: 130, alignItems: 'center' },
  // the bottom tucks up under the top a little, like an outfit laid out flat
  lower: { marginTop: -10 },
  // up to 3 × 40px discs, which fits inside the 130px card
  extras: { flexDirection: 'row', gap: 2, marginTop: -6 },
  discOuter: { backgroundColor: colors.black, padding: 4 },
  discInner: {
    flex: 1,
    borderWidth: 3,
    backgroundColor: colors.periwinkleDeep,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  gone: { fontFamily: fonts.thin, fontSize: 12, color: colors.white },
  lookTitle: { fontFamily: fonts.heavyItalic, fontSize: 18, color: colors.white, marginTop: 6, letterSpacing: -0.3 },
  captionRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 1 },
  caption: { fontFamily: fonts.thin, fontSize: 13, color: colors.white },
  // plain system font for the number, like the calendar's "worn:" counts
  number: { fontSize: 14, fontWeight: '600', color: colors.yellow },
  saved: { fontFamily: fonts.regular, fontSize: 12, letterSpacing: 1, color: colors.gold, marginTop: 2 },
  hint: {
    fontFamily: fonts.thin,
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    marginTop: 18,
  },
});
