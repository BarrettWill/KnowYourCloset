import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Orb } from './Orb';
import { colors, fonts, hardShadow } from './retro';

type Choice = { label: string; accessibilityLabel?: string; onPress: () => void };

/** Small in-app pop-up with a question and a row of orb buttons (works the same on iPhone and web). */
export function ChoiceSheet({
  visible,
  title,
  choices,
  onCancel,
}: {
  visible: boolean;
  title: string;
  choices: Choice[];
  onCancel: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel="Cancel">
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={[styles.title, hardShadow]}>{title}</Text>
          <View style={styles.row}>
            {choices.map((c) => (
              <Orb
                key={c.label}
                size={70}
                label={c.label}
                onPress={c.onPress}
                accessibilityLabel={c.accessibilityLabel ?? c.label}
              />
            ))}
          </View>
          <Pressable onPress={onCancel} hitSlop={10} accessibilityRole="button">
            <Text style={styles.cancel}>cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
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
    maxWidth: 320,
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
    backgroundColor: colors.periwinkleDeep,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: colors.black,
  },
  title: { fontFamily: fonts.heavyItalic, fontSize: 20, color: colors.white, textAlign: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-evenly', alignSelf: 'stretch', marginTop: 18 },
  cancel: {
    fontFamily: fonts.thin,
    fontSize: 14,
    color: colors.yellow,
    textDecorationLine: 'underline',
    marginTop: 16,
  },
});
