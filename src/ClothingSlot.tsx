import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';

import { ArrowRow, EXPERIMENT_TECHNO, technoCounter, trackLabel, VinylGrooves } from './experiment'; // EXPERIMENT_TECHNO
import { Orb } from './Orb';
import { colors, fonts } from './retro';
import { Piece, uriFor } from './storage';
import { WelcomeBox } from './WelcomeBox';

const isWeb = Platform.OS === 'web';

type Props = {
  /** Plural, lowercase: "tops". */
  title: string;
  /** Singular, lowercase: "top". */
  singular: string;
  /** Fashion Internet portrait-ring colour for this slot. */
  ringColor: string;
  items: Piece[];
  index: number;
  onIndexChange: (index: number) => void;
  onAdd: () => void;
  onRemove: (piece: Piece) => void;
  /** Slide the heading down to sit halfway between its normal spot and the top of the circle. */
  lowerHeading?: boolean;
  /** While new photos are being cut out: a short status like "cutting out...". */
  busyText?: string | null;
};

/** One row of the outfit: a section heading with a gold rule, then a ringed "portrait" disc you swipe through. */
export function ClothingSlot({
  title,
  singular,
  ringColor,
  items,
  index,
  onIndexChange,
  onAdd,
  onRemove,
  lowerHeading,
  busyText,
}: Props) {
  const listRef = useRef<FlatList<Piece>>(null);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  // The page the carousel is actually showing, so we only scroll when the parent asks for a different one.
  const shownIndex = useRef(index);

  useEffect(() => {
    if (!stage.w || index === shownIndex.current) return;
    shownIndex.current = index;
    // Wait a frame so newly added items are laid out before scrolling to them.
    requestAnimationFrame(() => listRef.current?.scrollToOffset({ offset: index * stage.w, animated: true }));
  }, [index, stage.w, items.length]);

  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const page = Math.round(e.nativeEvent.contentOffset.x / stage.w);
    if (page !== shownIndex.current) {
      shownIndex.current = page;
      if (!isWeb) Haptics.selectionAsync();
      onIndexChange(page);
    }
  };

  const step = (delta: number) => {
    const n = items.length;
    if (n < 2) return;
    if (!isWeb) Haptics.selectionAsync();
    onIndexChange((index + delta + n) % n);
  };

  const disc = Math.max(0, Math.min(stage.w - 96, stage.h - 6));
  const hasItems = items.length > 0;

  // The big circle is the "add" button: tap it to add a piece.
  const discPress = {
    onPress: onAdd,
    accessibilityRole: 'button' as const,
    accessibilityLabel: `Add a ${singular}`,
  };
  const discBox = { width: disc, height: disc, left: (stage.w - disc) / 2, top: (stage.h - disc) / 2 };
  // Gap between the heading and the top of the circle = heading margin + empty space above the disc.
  const headingShift = lowerHeading && disc > 0 ? (HEAD_MARGIN + (stage.h - disc) / 2) / 2 : 0;

  return (
    <View style={styles.section}>
      {/* "our.work ————" heading */}
      <View style={[styles.head, { transform: [{ translateY: headingShift }] }]}>
        <Text style={styles.headTitle}>your.{title}</Text>
        {EXPERIMENT_TECHNO && <ArrowRow />}
        <View style={styles.rule} />
        {EXPERIMENT_TECHNO ? (
          <Text style={[styles.count, technoCounter]}>
            {hasItems ? trackLabel(index + 1, items.length) : trackLabel(0, 0)}
          </Text>
        ) : (
          <Text style={styles.count}>{hasItems ? `${index + 1}/${items.length}` : '0/0'}</Text>
        )}
      </View>

      <View
        style={styles.stage}
        onLayout={(e) => setStage({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      >
        {disc > 0 && (
          // Black outer ring → coloured portrait ring → deep periwinkle disc
          <View style={[styles.discOuter, discBox, { borderRadius: disc / 2 }]}>
            <View style={[styles.discInner, { borderRadius: disc / 2, borderColor: ringColor }]}>
              {/* EXPERIMENT_TECHNO: Modjo vinyl grooves (disc minus black padding and ring border) */}
              {EXPERIMENT_TECHNO && <VinylGrooves size={disc - 14 - 8} />}
            </View>
          </View>
        )}

        {!hasItems ? (
          <>
            <Pressable {...discPress} style={[styles.discHit, discBox, { borderRadius: disc / 2 }]} />
            <View style={[styles.center, busyText ? { opacity: 0 } : null]} pointerEvents="box-none">
              <Pressable {...discPress}>
                <WelcomeBox
                  lead=""
                  // a small circle (short window) only has room for the one line; the heading above names it
                  highlight={disc >= 200 ? title : ''}
                  centerTitle
                  solid
                  compact
                  body={disc >= 200 ? `tap the circle to add your first ${singular}.` : `tap to add a ${singular}`}
                  // sized from the circle, not the row, so it sits inside the ring instead of covering it
                  style={{ width: Math.min(disc * 0.78, 240) }}
                />
              </Pressable>
            </View>
          </>
        ) : stage.w > 0 ? (
          <FlatList
            ref={listRef}
            style={StyleSheet.absoluteFill}
            data={items}
            keyExtractor={(p) => p.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={Math.min(index, items.length - 1)}
            getItemLayout={(_, i) => ({ length: stage.w, offset: stage.w * i, index: i })}
            onMomentumScrollEnd={onMomentumScrollEnd}
            renderItem={({ item }) => (
              <View style={[styles.page, { width: stage.w, height: stage.h }]}>
                {/* Only the circle is tappable; the space beside it is just for swiping. */}
                <Pressable
                  {...discPress}
                  onLongPress={() => onRemove(item)}
                  delayLongPress={350}
                  accessibilityHint="Hold to remove"
                  style={[styles.page, { width: disc, height: disc, borderRadius: disc / 2 }]}
                >
                  <Image
                    source={{ uri: uriFor(item) }}
                    style={{ width: disc * 0.92, height: stage.h * 0.96 }}
                    contentFit="contain"
                    transition={150}
                  />
                </Pressable>
              </View>
            )}
          />
        ) : null}

        {/* working on new photos: dark veil over the circle with a spinner and status */}
        {busyText && disc > 0 && (
          <View pointerEvents="none" style={[styles.busy, discBox, { borderRadius: disc / 2 }]}>
            <ActivityIndicator color={colors.yellow} />
            <Text style={styles.busyText}>{busyText}</Text>
          </View>
        )}

        {/* Navigation orbs, Gabocorp "back"-button style */}
        {items.length > 1 && (
          <>
            <Orb
              size={50}
              variant="thin"
              label="back"
              onPress={() => step(-1)}
              accessibilityLabel={`Previous ${singular}`}
              style={styles.prev}
            />
            <Orb
              size={50}
              variant="thin"
              label="next"
              onPress={() => step(1)}
              accessibilityLabel={`Next ${singular}`}
              style={styles.next}
            />
          </>
        )}
        {isWeb && hasItems && (
          // Mouse users can't comfortably long-press, so give them a button.
          <Orb
            size={38}
            variant="thin"
            label="drop"
            onPress={() => onRemove(items[index])}
            accessibilityLabel={`Remove this ${singular}`}
            style={styles.drop}
          />
        )}
      </View>
    </View>
  );
}

const HEAD_MARGIN = 4;

const styles = StyleSheet.create({
  section: { flex: 1 },
  busy: {
    position: 'absolute',
    backgroundColor: 'rgba(3,3,61,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    zIndex: 3,
  },
  busyText: { fontFamily: fonts.thin, fontSize: 16, letterSpacing: 2, color: colors.yellow },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, marginBottom: HEAD_MARGIN, zIndex: 2 },
  headTitle: { fontFamily: fonts.thin, fontSize: 20, letterSpacing: 3, color: colors.white },
  rule: { flex: 1, height: 1.5, backgroundColor: colors.gold, marginHorizontal: 10, marginTop: -2 },
  count: {
    fontFamily: fonts.regular,
    fontSize: 14,
    letterSpacing: 3,
    color: colors.gold,
    fontVariant: ['tabular-nums'],
  },
  stage: { flex: 1 },
  discOuter: { position: 'absolute', backgroundColor: colors.black, padding: 7 },
  discHit: { position: 'absolute' },
  discInner: { flex: 1, borderWidth: 4, backgroundColor: colors.periwinkleDeep },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  page: { alignItems: 'center', justifyContent: 'center' },
  prev: { position: 'absolute', left: 0, top: '50%', marginTop: -25 },
  next: { position: 'absolute', right: 0, top: '50%', marginTop: -25 },
  drop: { position: 'absolute', left: 8, bottom: 4 },
});
