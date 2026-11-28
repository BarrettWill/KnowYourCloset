import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { measureColor } from './bgremove/removeBackground';
import { categoryInfo } from './categories';
import { colorNameFor } from './colorDetect';
import { Orb } from './Orb';
import { colors, fonts, hardShadow } from './retro';
import { Piece, PieceTags, uriFor } from './storage';
import { PIECE_COLORS, SEASONS } from './tags';

type Props = {
  piece: Piece | null;
  onChange: (piece: Piece, tags: PieceTags) => void;
  onClose: () => void;
};

/** Pop-up for tagging a piece: seasons, main color and favorite. Changes save as you tap. */
export function TagSheet({ piece, onChange, onClose }: Props) {
  const tags = piece?.tags ?? {};
  const info = piece ? categoryInfo(piece.category) : null;

  const set = (patch: PieceTags) => piece && onChange(piece, { ...tags, ...patch });
  // "detect from photo": measure the saved image's main color (for pieces added before auto-detect existed)
  const [detecting, setDetecting] = useState(false);
  async function detect() {
    if (!piece || detecting) return;
    setDetecting(true);
    const rgb = await measureColor(uriFor(piece));
    setDetecting(false);
    if (rgb) set({ color: colorNameFor(rgb), colorAuto: true });
  }

  const toggle = <T,>(list: T[] | undefined, value: T) =>
    list?.includes(value) ? list.filter((v) => v !== value) : [...(list ?? []), value];

  return (
    <Modal visible={!!piece} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        {/* inner Pressable swallows taps so they don't close the sheet */}
        <Pressable style={styles.card} onPress={() => {}}>
          {piece && info && (
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              <View style={styles.top}>
                <View style={[styles.disc, { borderColor: info.ringColor }]}>
                  <Image source={{ uri: uriFor(piece) }} style={styles.img} contentFit="contain" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.title, hardShadow]}>tag this {info.singular}</Text>
                  <Pressable
                    onPress={() => set({ favorite: !tags.favorite })}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: !!tags.favorite }}
                    accessibilityLabel="Favorite"
                    style={styles.favRow}
                  >
                    <Text style={[styles.heart, tags.favorite && styles.heartOn]}>{tags.favorite ? '♥' : '♡'}</Text>
                    <Text style={styles.favText}>{tags.favorite ? 'a favorite' : 'mark as favorite'}</Text>
                  </Pressable>
                </View>
              </View>

              <Heading title="season" hint={tags.seasons?.length ? undefined : 'none picked = all year'} />
              <View style={styles.chips}>
                {SEASONS.map((s) => (
                  <Chip
                    key={s}
                    label={s}
                    on={!!tags.seasons?.includes(s)}
                    onPress={() => set({ seasons: toggle(tags.seasons, s) })}
                  />
                ))}
              </View>

              <Heading title="color" />
              <View style={styles.swatches}>
                {PIECE_COLORS.map((c) => {
                  const on = tags.color === c.name;
                  return (
                    <Pressable
                      key={c.name}
                      onPress={() => set({ color: on ? undefined : c.name, colorAuto: false })}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={c.name}
                      style={[styles.swatchRing, on && styles.swatchRingOn]}
                    >
                      <View style={[styles.swatch, { backgroundColor: c.swatch }]} />
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.colorRow}>
                <Text style={styles.colorName}>
                  {tags.color
                    ? tags.colorAuto
                      ? `${tags.color} · auto-detected, tap a swatch to change`
                      : tags.color
                    : 'no color picked'}
                </Text>
                {detecting ? (
                  <ActivityIndicator size="small" color={colors.yellow} />
                ) : (
                  <Text style={styles.detect} onPress={detect} accessibilityRole="button">
                    detect from photo
                  </Text>
                )}
              </View>

              <Orb size={52} label="done" onPress={onClose} accessibilityLabel="Done tagging" style={styles.done} />
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Heading({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.head}>
      <Text style={styles.headTitle}>{title}</Text>
      <View style={styles.rule} />
      {hint && <Text style={styles.headHint}>{hint}</Text>}
    </View>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      style={[styles.chip, on && styles.chipOn]}
    >
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(3,3,61,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '90%',
    backgroundColor: colors.periwinkleDeep,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: colors.black,
  },
  content: { padding: 16, paddingBottom: 18 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 6 },
  disc: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 3,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  img: { width: 70, height: 70 },
  title: { fontFamily: fonts.heavyItalic, fontSize: 19, color: colors.white },
  favRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  heart: { fontSize: 22, color: 'rgba(255,255,255,0.7)' },
  heartOn: { color: colors.fiPink },
  favText: { fontFamily: fonts.thin, fontSize: 14, color: colors.white },
  head: { flexDirection: 'row', alignItems: 'center', marginTop: 14, marginBottom: 8 },
  headTitle: { fontFamily: fonts.thin, fontSize: 16, letterSpacing: 3, color: colors.white },
  rule: { flex: 1, height: 1.5, backgroundColor: colors.gold, marginHorizontal: 8, marginTop: -2 },
  headHint: { fontFamily: fonts.thin, fontSize: 12, color: colors.gold },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  chipOn: { backgroundColor: colors.yellow, borderColor: colors.black },
  chipText: { fontFamily: fonts.regular, fontSize: 13, color: colors.white },
  chipTextOn: { color: colors.black },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  swatchRing: { padding: 2, borderRadius: 17, borderWidth: 2, borderColor: 'transparent' },
  swatchRingOn: { borderColor: colors.yellow },
  swatch: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: colors.black },
  colorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 6 },
  colorName: { flex: 1, fontFamily: fonts.thin, fontSize: 13, color: colors.gold },
  detect: { fontFamily: fonts.thin, fontSize: 13, color: colors.yellow, textDecorationLine: 'underline' },
  done: { alignSelf: 'center', marginTop: 18 },
});
