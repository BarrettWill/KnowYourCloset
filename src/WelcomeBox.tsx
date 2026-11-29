import { useId } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { colors, fonts, hardShadow } from './retro';

type Props = {
  highlight: string;
  body: string;
  /** Yellow words before the teal highlight. */
  lead?: string;
  /** Centre the title line in the box. */
  centerTitle?: boolean;
  /** Flat orange instead of the fading gradient. */
  solid?: boolean;
  /** Smaller text and padding, for a box that has to fit inside something (like a clothing circle). */
  compact?: boolean;
  style?: ViewStyle;
};

/** The orange-fading "Welcome to Gabocorp Imaging" panel, used for empty states. */
export function WelcomeBox({ highlight, body, lead = 'Welcome to ', centerTitle, solid, compact, style }: Props) {
  const gradientId = 'wb' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View style={[styles.box, compact && styles.boxCompact, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.orange} stopOpacity="1" />
            <Stop offset="0.35" stopColor="#B8400E" stopOpacity="0.9" />
            <Stop offset="1" stopColor="#3A0F20" stopOpacity="0.55" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" rx="14" fill={solid ? colors.orange : `url(#${gradientId})`} />
      </Svg>
      {(lead || highlight) !== '' && (
        <Text style={[styles.title, compact && styles.titleCompact, hardShadow, centerTitle && { textAlign: 'center' }]}>
          <Text style={{ color: colors.yellow }}>{lead}</Text>
          <Text style={{ color: colors.teal }}>{highlight}</Text>
        </Text>
      )}
      <Text style={[styles.body, compact && styles.bodyCompact]}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, borderRadius: 14, overflow: 'hidden' },
  title: { fontFamily: fonts.heavyItalic, fontSize: 17, marginBottom: 6 },
  body: { fontFamily: fonts.thin, fontSize: 16, lineHeight: 23, color: colors.white },
  boxCompact: { paddingHorizontal: 10, paddingTop: 7, paddingBottom: 9, borderRadius: 12 },
  titleCompact: { fontSize: 14, marginBottom: 2 },
  bodyCompact: { fontSize: 13, lineHeight: 17, textAlign: 'center' },
});
