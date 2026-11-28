import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';

import { measureColor } from './bgremove/removeBackground';
import { categoryInfo } from './categories';
import { colorNameFor } from './colorDetect';
import { costPerWearText, money } from './money';
import { NumberInput } from './NumberInput';
import { Orb } from './Orb';
import { colors, fonts, hardShadow } from './retro';
import { SIZE_GUIDE } from './sizes';
import { Piece, PieceTags, uriFor } from './storage';
import { PIECE_COLORS, SEASONS } from './tags';

type Props = {
  piece: Piece | null;
  /** How many days this piece has been worn, for cost per wear. */
  worn: number;
  onChange: (piece: Piece, tags: PieceTags) => void;
  onClose: () => void;
};

/** Pop-up for tagging a piece: favorite, seasons, color, price and size guide. Changes save as you tap or type. */
export function TagSheet({ piece, worn, onChange, onClose }: Props) {
  const tags = piece?.tags ?? {};
  const info = piece ? categoryInfo(piece.category) : null;
  const sizeFields = piece ? SIZE_GUIDE[piece.category] : undefined;
  const cpw = costPerWearText(tags.price, worn);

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
      {/* lifts the card above the keyboard while typing a number */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
          {/* inner Pressable swallows taps so they don't close the sheet */}
          <Pressable style={styles.card} onPress={() => {}}>
            {piece && info && (
              <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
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

                <Heading title="price" hint="for cost per wear" />
                <View style={styles.row}>
                  <Text style={styles.unit}>$</Text>
                  <NumberInput
                    key={`${piece.id}-price`}
                    value={tags.price}
                    onChange={(price) => set({ price })}
                    accessibilityLabel="Price in dollars"
                    width={84}
                  />
                  <Text style={styles.cpw}>
                    {tags.price == null
                      ? 'what you paid'
                      : `${money(tags.price)} · worn ${worn}× · ${cpw ?? 'wear it to bring the cost down'}`}
                  </Text>
                </View>

                {sizeFields && (
                  <>
                    <Heading title="size guide" hint="inches, laid flat" />
                    {sizeFields.map((field) => (
                      <View key={field.key} style={styles.row}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.sizeLabel}>{field.label}</Text>
                          <Text style={styles.sizeHint}>{field.hint}</Text>
                        </View>
                        <NumberInput
                          key={`${piece.id}-${field.key}`}
                          value={tags.measurements?.[field.key]}
                          onChange={(value) => set({ measurements: { ...tags.measurements, [field.key]: value } })}
                          accessibilityLabel={`${field.label} in inches`}
                        />
                        <Text style={styles.unit}>in</Text>
                      </View>
                    ))}
                    <Pressable
                      onPress={() => set({ fitsWell: !tags.fitsWell })}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: !!tags.fitsWell }}
                      style={styles.fitRow}
                    >
                      <View style={[styles.box, tags.fitsWell && styles.boxOn]}>
                        {tags.fitsWell && <Text style={styles.tick}>✓</Text>}
                      </View>
                      <Text style={styles.fitText}>
                        fits me well <Text style={styles.sizeHint}>· used as your fit in fit check</Text>
                      </Text>
                    </Pressable>
                  </>
                )}

                <Orb size={52} label="done" onPress={onClose} accessibilityLabel="Done tagging" style={styles.done} />
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  unit: { fontFamily: fonts.thin, fontSize: 13, color: colors.white, minWidth: 10 },
  cpw: { flex: 1, fontFamily: fonts.thin, fontSize: 13, lineHeight: 17, color: colors.gold },
  sizeLabel: { fontFamily: fonts.regular, fontSize: 14, color: colors.white },
  sizeHint: { fontFamily: fonts.thin, fontSize: 11, color: colors.gold },
  fitRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  box: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.yellow, borderColor: colors.black },
  tick: { fontSize: 13, lineHeight: 16, color: colors.black, fontWeight: '700' },
  fitText: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.white },
  done: { alignSelf: 'center', marginTop: 18 },
});
