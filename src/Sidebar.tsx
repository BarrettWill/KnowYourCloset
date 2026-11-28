import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';

import { ClipArt } from './ClipArt';
import { colors, fonts } from './retro';
import { SECTIONS } from './sections';

export const SIDEBAR_WIDTH = 74;

/** Fashion Internet-style menu: a strip of clip art with tilted, shadowed captions. */
export function Sidebar() {
  const pathname = usePathname();

  return (
    <View style={styles.panel} accessibilityRole="menu">
      {SECTIONS.map((s) => {
        const active = s.href === pathname;
        return (
          <Pressable
            key={s.slug}
            onPress={() => !active && router.replace(s.href as never)}
            accessibilityRole="menuitem"
            accessibilityLabel={s.label}
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [styles.item, { transform: [{ scale: pressed ? 0.9 : 1 }] }]}
          >
            <View style={[styles.artWrap, active && { backgroundColor: s.color + '2E' }]}>
              <ClipArt name={s.art} size={50} />
            </View>
            <Text style={[styles.caption, { color: s.color }]} numberOfLines={2}>
              {s.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    width: SIDEBAR_WIDTH,
    backgroundColor: colors.periwinkleDeep, // same deep periwinkle as the clothing discs
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 3,
    borderColor: colors.black,
    // Three-quarters of the full height, centred vertically, with the icons spread evenly down it.
    height: '75%',
    alignSelf: 'center',
    paddingVertical: 8,
    justifyContent: 'space-evenly',
    alignItems: 'center',
  },
  // Each item is only as tall as its icon + caption, so the visible gap between items is the same everywhere.
  item: { alignItems: 'center', width: '100%' },
  artWrap: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  caption: {
    fontFamily: fonts.caption,
    fontSize: 12,
    marginTop: -8,
    letterSpacing: -0.2,
    lineHeight: 13,
    textAlign: 'center',
    transform: [{ rotate: '-9deg' }],
    // the soft grey "reflection" shadow under Fashion Internet's captions
    textShadowColor: 'rgba(0,0,0,0.28)',
    textShadowOffset: { width: 1.5, height: 2.5 },
    textShadowRadius: 0,
  },
});
