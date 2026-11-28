import { useId } from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { colors, fonts, hardShadow } from './retro';

type Props = {
  size: number;
  label: string;
  /** 'heavy' = big italic Gabocorp nav label that spills past the orb; 'thin' = small tracked label like the "back" button. */
  variant?: 'heavy' | 'thin';
  labelColor?: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: ViewStyle;
};

/** Glossy teal-to-violet sphere sitting in a black ring, straight off the Gabocorp nav. */
export function Orb({
  size,
  label,
  variant = 'heavy',
  labelColor = colors.white,
  onPress,
  disabled,
  accessibilityLabel,
  style,
}: Props) {
  const gradientId = 'orb' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const r = size / 2;
  const fontSize = variant === 'heavy' ? Math.max(15, size * 0.3) : Math.max(12, size * 0.3);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [{ width: size, height: size, transform: [{ scale: pressed ? 0.92 : 1 }] }, style]}
    >
      {/* When disabled, dim the sphere a lot but the label only slightly, so it stays readable. */}
      <Svg width={size} height={size} opacity={disabled ? 0.35 : 1}>
        <Defs>
          <RadialGradient id={gradientId} cx="38%" cy="30%" r="70%" fx="34%" fy="26%">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="0.14" stopColor="#CFF3F2" />
            <Stop offset="0.42" stopColor="#2BA3B3" />
            <Stop offset="0.75" stopColor="#3A2DB8" />
            <Stop offset="1" stopColor="#170B66" />
          </RadialGradient>
        </Defs>
        <Circle cx={r} cy={r} r={r} fill={colors.black} />
        <Circle cx={r} cy={r} r={r * 0.74} fill={`url(#${gradientId})`} />
      </Svg>

      {/* Label overlaps the orb and is allowed to spill past it, like "our.prices". */}
      <View pointerEvents="none" style={[styles.labelWrap, { left: -size, right: -size, opacity: disabled ? 0.8 : 1 }]}>
        <Text
          numberOfLines={1}
          style={[
            variant === 'heavy' ? styles.heavy : styles.thin,
            { fontSize, color: labelColor },
            variant === 'heavy' && hardShadow,
          ]}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  labelWrap: { position: 'absolute', top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  heavy: { fontFamily: fonts.heavyItalic, letterSpacing: -0.5 },
  thin: {
    fontFamily: fonts.regular,
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
});
