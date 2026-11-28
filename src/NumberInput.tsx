import { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { colors, fonts } from './retro';

/** Turns what was typed into a number: a positive value (2 decimals at most), or undefined to clear it. */
export function parseAmount(text: string): number | undefined {
  const n = parseFloat(text.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : undefined;
}

/**
 * Small rounded number box with a decimal keypad. It keeps the raw text so half-typed values like "21."
 * stay in the box, and reports the parsed number (undefined when empty).
 */
export function NumberInput({
  value,
  onChange,
  accessibilityLabel,
  placeholder = '—',
  width = 64,
}: {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  accessibilityLabel: string;
  placeholder?: string;
  width?: number;
}) {
  const [text, setText] = useState(value != null ? String(value) : '');
  return (
    <TextInput
      value={text}
      onChangeText={(t) => {
        setText(t);
        onChange(parseAmount(t));
      }}
      keyboardType="decimal-pad"
      placeholder={placeholder}
      placeholderTextColor="rgba(255,255,255,0.4)"
      maxLength={7}
      selectTextOnFocus
      style={[styles.input, { width }]}
      accessibilityLabel={accessibilityLabel}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
    backgroundColor: colors.navy,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.white,
    textAlign: 'center',
  },
});
