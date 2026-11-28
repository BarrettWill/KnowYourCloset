import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';

import { colors, fonts } from './retro';
import { Piece, uriFor } from './storage';

const isWeb = Platform.OS === 'web';

type Props = {
  title: string;
  singular: string;
  ringColor: string;
  items: Piece[];
  /** Index of the piece showing, or -1 for "none". */
  index: number;
  onIndexChange: (index: number) => void;
  onAdd: () => void;
  onRemove: (piece: Piece) => void;
  busy?: boolean;
  size?: number;
};

/**
 * A small optional circle under the outfit (outerwear, shoes, accessories).
 * Tap cycles through your pieces and "none"; the little + adds another; hold removes the one showing.
 */
export function ExtraSlot({
  title,
  singular,
  ringColor,
  items,
  index,
  onIndexChange,
  onAdd,
  onRemove,
  busy,
  size = 66,
}: Props) {
  const piece = index >= 0 ? items[Math.min(index, items.length - 1)] : undefined;
  const empty = items.length === 0;

  function cycle() {
    if (empty) return onAdd();
    if (!isWeb) Haptics.selectionAsync();
    // pieces 0..n-1, then "none" (-1), then back to the first
    onIndexChange(index >= items.length - 1 ? -1 : index + 1);
  }

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={cycle}
        onLongPress={piece ? () => onRemove(piece) : undefined}
        delayLongPress={350}
        accessibilityRole="button"
        accessibilityLabel={
          empty ? `Add ${aOrAn(singular)}` : piece ? `${title}: ${index + 1} of ${items.length}` : `${title}: none`
        }
        accessibilityHint={empty ? undefined : 'Tap for the next one. Hold to remove it.'}
        style={({ pressed }) => [
          styles.outer,
          { width: size, height: size, borderRadius: size / 2, opacity: pressed ? 0.8 : 1 },
        ]}
      >
        <View style={[styles.inner, { borderRadius: size / 2, borderColor: ringColor }]}>
          {piece ? (
            <Image
              source={{ uri: uriFor(piece) }}
              style={{ width: size * 0.72, height: size * 0.72 }}
              contentFit="contain"
            />
          ) : (
            <Text style={styles.none}>{empty ? '+ add' : 'none'}</Text>
          )}
          {busy && (
            <View style={[StyleSheet.absoluteFill, styles.busy]}>
              <ActivityIndicator color={colors.yellow} size="small" />
            </View>
          )}
        </View>
      </Pressable>

      {/* add another */}
      {!empty && (
        <Pressable
          onPress={onAdd}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Add ${aOrAn(singular)}`}
          style={[styles.plus, { borderColor: ringColor }]}
        >
          <Text style={styles.plusText}>+</Text>
        </Pressable>
      )}

      <Text style={[styles.caption, { color: ringColor }]} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

const aOrAn = (word: string) => (/^[aeiou]/.test(word) ? `an ${word}` : `a ${word}`);

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  outer: { backgroundColor: colors.black, padding: 4 },
  inner: {
    flex: 1,
    borderWidth: 3,
    backgroundColor: colors.periwinkleDeep,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  none: { fontFamily: fonts.thin, fontSize: 12, letterSpacing: 1, color: 'rgba(255,255,255,0.75)' },
  busy: { backgroundColor: 'rgba(3,3,61,0.72)', alignItems: 'center', justifyContent: 'center' },
  plus: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusText: { color: colors.white, fontSize: 14, lineHeight: 16, fontWeight: '700' },
  caption: {
    fontFamily: fonts.caption,
    fontSize: 12,
    marginTop: 2,
    transform: [{ rotate: '-6deg' }],
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 1, height: 1.5 },
    textShadowRadius: 0,
  },
});
