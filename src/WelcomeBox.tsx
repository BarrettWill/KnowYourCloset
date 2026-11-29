import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import { colors, fonts, hardShadow } from './retro';

type Props = {
  highlight: string;
  body: string;
  /** Yellow words before the teal highlight. */
  lead?: string;
  /** Centre the title line in the box. */
  centerTitle?: boolean;
  /** Smaller text and padding, for a box that has to fit inside something (like a clothing circle). */
  compact?: boolean;
  style?: ViewStyle;
};

/** The flat orange "Welcome to Gabocorp Imaging" panel, used for empty states. */
export function WelcomeBox({ highlight, body, lead = 'Welcome to ', centerTitle, compact, style }: Props) {
  return (
    <View style={[styles.box, compact && styles.boxCompact, style]}>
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
  box: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    borderRadius: 14,
    backgroundColor: colors.orange,
  },
  title: { fontFamily: fonts.heavyItalic, fontSize: 17, marginBottom: 6 },
  body: { fontFamily: fonts.thin, fontSize: 16, lineHeight: 23, color: colors.white },
  boxCompact: { paddingHorizontal: 10, paddingTop: 7, paddingBottom: 9, borderRadius: 12 },
  titleCompact: { fontSize: 14, marginBottom: 2 },
  bodyCompact: { fontSize: 13, lineHeight: 17, textAlign: 'center' },
});
