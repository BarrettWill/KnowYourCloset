import { ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Backdrop } from './Backdrop';
import { EXPERIMENT_Y2K, Y2KBoxedLetter } from './experiment'; // EXPERIMENT_Y2K
import { colors, fonts, taglineColors } from './retro';
import { Sidebar, SIDEBAR_WIDTH } from './Sidebar';

/** "it's all about..." with each letter in a different Fashion Internet colour. */
export function Tagline({ text, size = 16 }: { text: string; size?: number }) {
  let colorIndex = 0;
  return (
    <Text style={[styles.tagline, { fontSize: size }]}>
      {[...text].map((ch, i) => (
        <Text key={i} style={{ color: ch === ' ' ? undefined : taglineColors[colorIndex++ % taglineColors.length] }}>
          {ch}
        </Text>
      ))}
    </Text>
  );
}

const CONTACT_EMAIL = 'wfbarrett.nyc@gmail.com';

/** Contact email at the bottom of every page. Tap to email. */
function ContactEmail() {
  return (
    <Text
      style={styles.contact}
      numberOfLines={1}
      adjustsFontSizeToFit
      accessibilityRole="link"
      accessibilityLabel={CONTACT_EMAIL}
      onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`)}
    >
      {CONTACT_EMAIL}
    </Text>
  );
}

/** Windows at least this wide (a laptop or desktop browser, a tablet on its side) get the roomier layout. */
const DESKTOP = 900;

/**
 * How wide the page content may grow. Phones always fill the screen. On a desktop, pages built from
 * wrapping grids (closet racks, saved looks, cleanout) use the extra room; the rest stay a column
 * so circles and text don't stretch.
 */
function contentWidth(windowWidth: number, wide: boolean) {
  if (windowWidth < DESKTOP) return 480;
  return wide ? 920 : 560;
}

/** Shared page frame: Gabocorp backdrop, Fashion Internet masthead, clip-art sidebar on the left. */
export function Shell({ children, footer, wide = false }: { children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const desktop = width >= DESKTOP;
  const maxWidth = contentWidth(width, wide);
  const gap = desktop ? 28 : 8;
  // The sidebar and content travel together as one centred block, so on a wide window the menu sits
  // beside the page instead of stranded at the far left edge. On a desktop the right side gets the same
  // margin as the sidebar takes up, so the content lines up under the logo.
  const side = 12 + SIDEBAR_WIDTH + gap;
  const row = {
    gap,
    paddingRight: desktop ? side : 10,
    maxWidth: side + maxWidth + (desktop ? side : 10),
  };

  return (
    <View style={styles.screen}>
      <Backdrop />
      <View style={[styles.column, { paddingTop: insets.top + 4, paddingBottom: Math.max(insets.bottom, 10) }]}>
        <Pressable
          style={styles.masthead}
          onPress={() => pathname !== '/' && router.replace('/')}
          accessibilityRole="header"
          accessibilityLabel="Know Your Closet, home"
        >
          {/* EXPERIMENT_Y2K: Sebastian-style boxed letter ("clo[s]et"); otherwise the plain logo */}
          {EXPERIMENT_Y2K ? (
            <View style={styles.logoRow}>
              <Text style={styles.logo}>know your clo</Text>
              <Y2KBoxedLetter letter="s" style={styles.logo} lineHeight={50} />
              <Text style={styles.logo}>et</Text>
            </View>
          ) : (
            <Text style={styles.logo}>know your closet</Text>
          )}
          <Tagline text="it's all about..." />
        </Pressable>

        <View style={[styles.body, row]}>
          <Sidebar />
          {/* Page content stays a phone-width column, centred in the space right of the sidebar. */}
          <View style={styles.contentArea}>
            <View style={[styles.content, { maxWidth }]}>{children}</View>
          </View>
        </View>

        {/* Footer lines up with the page content (not the whole screen), so it centres under the same things. */}
        <View style={[styles.footerRow, row]}>
          <View style={{ width: SIDEBAR_WIDTH }} />
          <View style={styles.contentArea}>
            <View style={[styles.footer, { maxWidth }]}>
              {footer}
              <ContactEmail />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy },
  column: { flex: 1 },
  masthead: { alignItems: 'center', marginBottom: 6 },
  logoRow: { flexDirection: 'row' }, // EXPERIMENT_Y2K
  logo: { fontFamily: fonts.logo, fontSize: 46, lineHeight: 50, letterSpacing: -1.5, color: colors.white },
  tagline: { fontFamily: fonts.times, letterSpacing: 2.5, marginTop: -2 },
  // The sidebar sits near the left edge of the screen with a small gap.
  body: { flex: 1, flexDirection: 'row', paddingLeft: 12, paddingRight: 10, width: '100%', alignSelf: 'center' },
  contentArea: { flex: 1, alignItems: 'center' },
  content: { flex: 1, width: '100%' },
  footerRow: { flexDirection: 'row', paddingLeft: 12, paddingRight: 10, width: '100%', alignSelf: 'center' },
  footer: { width: '100%', alignItems: 'center', paddingTop: 6 },
  contact: { fontFamily: fonts.thin, fontSize: 22, color: colors.yellow, letterSpacing: 0.5, textAlign: 'center' },
});
