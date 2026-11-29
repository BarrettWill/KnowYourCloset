import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';

import { ClipArt } from './ClipArt';
import { colors, fonts } from './retro';
import { SECTIONS } from './sections';

export const SIDEBAR_WIDTH = 74;

/** Fashion Internet-style menu: a strip of clip art with tilted, shadowed captions. */
export function Sidebar() {
  const pathname = usePathname();
  // On a short window (a laptop with the browser toolbars showing, a phone on its side) the icons
  // shrink so every caption still fits without running into the next icon.
  const [height, setHeight] = useState(0);
  const perItem = height > 0 ? (height - 16) / SECTIONS.length : 90;
  const art = Math.round(Math.max(28, Math.min(50, perItem - 30)));

  return (
    <View style={styles.panel} accessibilityRole="menu" onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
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
            <View
              style={[
                styles.artWrap,
                { width: art + 10, height: art + 10, borderRadius: (art + 10) / 2 },
                active && { backgroundColor: s.color + '2E' },
              ]}
            >
              <ClipArt name={s.art} size={art} />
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
    // On a short window it grows toward the full height so the icons don't have to shrink as much.
    height: '75%',
    minHeight: 440,
    maxHeight: '100%',
    alignSelf: 'center',
    paddingVertical: 8,
    justifyContent: 'space-evenly',
    alignItems: 'center',
  },
  // Each item is only as tall as its icon + caption, so the visible gap between items is the same everywhere.
  item: { alignItems: 'center', width: '100%' },
  artWrap: { alignItems: 'center', justifyContent: 'center' },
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
