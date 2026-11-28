import { StyleSheet, Text, View } from 'react-native';
import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';

import { ClipArt } from '../ClipArt';
import { Orb } from '../Orb';
import { colors, fonts, hardShadow } from '../retro';
import { SECTIONS } from '../sections';
import { Shell, Tagline } from '../Shell';

/** Placeholder page for every sidebar item except the closet itself. */
export default function SectionPage() {
  const { section } = useLocalSearchParams<{ section: string }>();
  const info = SECTIONS.find((s) => s.slug === section && s.href !== '/');
  if (!info) return <Redirect href="/" />;

  return (
    <Shell>
      <Stack.Screen options={{ title: `${info.label} · Know Your Closet` }} />

      {/* Gabocorp "our.work" corner: title in a big periwinkle circle with a back orb */}
      <View style={styles.titleDisc}>
        <Text style={[styles.title, hardShadow]} numberOfLines={1} adjustsFontSizeToFit>
          our.{info.slug}
        </Text>
        <Orb size={48} variant="thin" label="back" onPress={() => router.replace('/')} accessibilityLabel="Back to closet" />
      </View>

      <View style={styles.heading}>
        <Text style={styles.headTitle}>{info.label}</Text>
        <View style={styles.rule} />
      </View>

      <View style={styles.body}>
        <ClipArt name={info.art} size={96} />
        <Text style={styles.construction}>this page is under construction</Text>
        <Tagline text="check back soon..." size={15} />
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  titleDisc: {
    width: 190,
    height: 190,
    borderRadius: 95,
    marginTop: 4,
    marginLeft: -6,
    backgroundColor: colors.periwinkleDeep,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  title: { fontFamily: fonts.heavyItalic, fontSize: 28, color: colors.white, letterSpacing: -0.5 },
  heading: { flexDirection: 'row', alignItems: 'center', marginTop: 16, paddingHorizontal: 6 },
  headTitle: { fontFamily: fonts.thin, fontSize: 20, letterSpacing: 3, color: colors.white },
  rule: { flex: 1, height: 1.5, backgroundColor: colors.gold, marginLeft: 10, marginTop: -2 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 40 },
  construction: { fontFamily: fonts.thin, fontSize: 17, letterSpacing: 1.5, color: colors.white, textAlign: 'center' },
});
