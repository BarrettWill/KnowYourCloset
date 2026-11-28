import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { categoryInfo } from './categories';
import { NumberInput } from './NumberInput';
import { Orb } from './Orb';
import { colors, fonts, hardShadow } from './retro';
import { FitVerdict, SIZE_GUIDE, compareToFit, fitProfile } from './sizes';
import type { Category, Measurement, Piece } from './storage';

const FIT_CATEGORIES: Category[] = ['top', 'bottom'];

const TONE_COLOR: Record<FitVerdict['tone'], string> = {
  match: colors.teal,
  close: colors.yellow,
  off: colors.fiPink,
};

/**
 * Shopping helper: type in a listing's measurements and see how each compares to your fit,
 * the average of the pieces you've marked "fits me well".
 */
export function FitCheckSheet({
  visible,
  pieces,
  onClose,
}: {
  visible: boolean;
  /** Pieces in the closet. */
  pieces: Piece[];
  onClose: () => void;
}) {
  const [category, setCategory] = useState<Category>('top');
  const [listing, setListing] = useState<Partial<Record<Measurement, number>>>({});
  const fields = SIZE_GUIDE[category] ?? [];
  const info = categoryInfo(category);

  const profile = useMemo(() => fitProfile(pieces, category), [pieces, category]);
  const fitCount = pieces.filter((p) => p.category === category && p.tags?.fitsWell).length;

  function pick(next: Category) {
    setCategory(next);
    setListing({});
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
          <Pressable style={styles.card} onPress={() => {}}>
            <ScrollView
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={[styles.title, hardShadow]}>fit.check</Text>
              <Text style={styles.intro}>
                shopping? type in a listing’s measurements to see how they compare to {info.title} that fit you.
              </Text>

              <View style={styles.chips}>
                {FIT_CATEGORIES.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => pick(c)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: c === category }}
                    style={[styles.chip, c === category && styles.chipOn]}
                  >
                    <Text style={[styles.chipText, c === category && styles.chipTextOn]}>{categoryInfo(c).title}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.basis}>
                {fitCount === 0
                  ? `no ${info.title} marked “fits me well” yet. tap a ${info.singular} on the rack, add its measurements and tick the box.`
                  : `your fit: ${fitCount === 1 ? `your one ${info.singular}` : `average of ${fitCount} ${info.title}`} marked “fits me well”`}
              </Text>

              {fields.map((field) => {
                const mine = profile[field.key]?.value;
                const theirs = listing[field.key];
                const verdict = mine != null && theirs != null ? compareToFit(field, theirs, mine) : null;
                return (
                  <View key={field.key} style={styles.field}>
                    <View style={styles.row}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.label}>{field.label}</Text>
                        <Text style={styles.mine}>{mine != null ? `yours: ${mine}″` : 'no fit measurement yet'}</Text>
                      </View>
                      <NumberInput
                        key={`${category}-${field.key}`}
                        value={theirs}
                        onChange={(v) => setListing((l) => ({ ...l, [field.key]: v }))}
                        accessibilityLabel={`Listing ${field.label} in inches`}
                      />
                      <Text style={styles.unit}>in</Text>
                    </View>
                    {verdict && (
                      <Text style={[styles.verdict, { color: TONE_COLOR[verdict.tone] }]}>
                        {verdict.tone === 'match' ? '✓ ' : ''}
                        {verdict.text}
                      </Text>
                    )}
                  </View>
                );
              })}

              <Orb size={52} label="done" onPress={onClose} accessibilityLabel="Close fit check" style={styles.done} />
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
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
  title: { fontFamily: fonts.heavyItalic, fontSize: 22, color: colors.white },
  intro: { fontFamily: fonts.thin, fontSize: 14, lineHeight: 19, color: colors.white, marginTop: 4 },
  chips: { flexDirection: 'row', gap: 8, marginTop: 12 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  chipOn: { backgroundColor: colors.yellow, borderColor: colors.black },
  chipText: { fontFamily: fonts.regular, fontSize: 13, color: colors.white },
  chipTextOn: { color: colors.black },
  basis: { fontFamily: fonts.thin, fontSize: 12, lineHeight: 16, color: colors.gold, marginTop: 10, marginBottom: 6 },
  field: { marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: fonts.regular, fontSize: 14, color: colors.white },
  mine: { fontFamily: fonts.thin, fontSize: 11, color: colors.gold },
  unit: { fontFamily: fonts.thin, fontSize: 13, color: colors.white, minWidth: 10 },
  verdict: { fontFamily: fonts.regular, fontSize: 13, marginTop: 3 },
  done: { alignSelf: 'center', marginTop: 18 },
});
