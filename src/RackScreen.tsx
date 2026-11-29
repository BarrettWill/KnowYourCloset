import { ComponentRef, useCallback, useId, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, Line, Path, RadialGradient, Stop } from 'react-native-svg';

import { CATEGORIES, groupByCategory, inCloset } from './categories';
import { confirmRemove, notify } from './dialogs';
import { FitCheckSheet } from './FitCheckSheet';
import { Orb } from './Orb';
import { wearStats } from './outfits';
import { colors, fonts } from './retro';
import { Shell } from './Shell';
import { sizeSummary } from './sizes';
import {
  OutfitLog,
  Piece,
  PieceTags,
  Season,
  deleteImage,
  loadOutfitLog,
  loadPieces,
  savePieces,
  uriFor,
} from './storage';
import { TagSheet } from './TagSheet';
import { PIECE_COLORS, SEASONS, seasonFits, swatchFor } from './tags';

/** What the closet is narrowed down to. Filters combine: a favorite AND fall AND navy. */
type Filters = { favorite: boolean; season: Season | null; color: string | null };
const NO_FILTERS: Filters = { favorite: false, season: null, color: null };

function matches(p: Piece, f: Filters): boolean {
  if (f.favorite && !p.tags?.favorite) return false;
  if (f.season && !seasonFits(p, f.season)) return false; // untagged pieces count as all year
  if (f.color && p.tags?.color !== f.color) return false;
  return true;
}

const isWeb = Platform.OS === 'web';

// Rack geometry (px). The rail runs along RAIL_Y; each hanger's hook is drawn to curl over it.
const RAIL_Y = 14;
const RAIL_MARGIN = 16; // gap between the posts and the hangers
const ITEM_W = 100; // widest a hanger slot gets
const MIN_ITEM_W = 84; // narrowest a slot gets before the rack starts to look crowded
const MIN_PER_RACK = 3;
const MAX_PER_RACK = 10; // only reached on a wide desktop window
const HANGER_H = 54;
const IMG_H = 118;
const RACK_H = 230;
const GRID_CELL = 84; // narrowest a "show all" grid cell gets (same as a rack slot)
const GRID_BORDER = 2;
const GRID_IMG_H = 72; // picture height in the "show all" grid, smaller than on the rack so more fit

/** Bright hanger colours, from the Fashion Internet / Kasander palette. */
const HANGER_COLORS = ['#FF3FA4', '#FF9A1F', '#FFD500', '#9BE22D', '#2AD1A3', '#3FC6E8', '#B66BFF'];

/** How many hangers go on one rack: as many ~84px slots as the rail fits, kept between 3 and 10. */
function perRack(railW: number) {
  return Math.max(MIN_PER_RACK, Math.min(MAX_PER_RACK, Math.floor(railW / MIN_ITEM_W)));
}

/** A random-looking but stable colour for each piece, never the same as the hanger next to it. */
function hangerColors(items: Piece[]): string[] {
  const out: string[] = [];
  for (const piece of items) {
    let h = 0;
    for (const ch of piece.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    let i = h % HANGER_COLORS.length;
    if (HANGER_COLORS[i] === out[out.length - 1]) i = (i + 1) % HANGER_COLORS.length;
    out.push(HANGER_COLORS[i]);
  }
  return out;
}

/** Every piece you own, hanging on one clothes rack per category. */
export function RackScreen() {
  const [allPieces, setAllPieces] = useState<Piece[]>([]);
  const [log, setLog] = useState<OutfitLog>({});

  // Re-read the saved closet every time this page comes into view, so pieces added or removed
  // on any other page always show up here.
  useFocusEffect(
    useCallback(() => {
      Promise.all([loadPieces(), loadOutfitLog()]).then(([p, l]) => {
        setAllPieces(p);
        setLog(l);
      });
    }, []),
  );

  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const filtering = filters.favorite || !!filters.season || !!filters.color;
  const closetPieces = useMemo(() => allPieces.filter(inCloset), [allPieces]);
  const byCategory = useMemo(
    () => groupByCategory(allPieces.filter((p) => matches(p, filters))),
    [allPieces, filters],
  );
  const shownCount = Object.values(byCategory).reduce((n, list) => n + list.length, 0);
  const wornCounts = useMemo(() => wearStats(log).count, [log]);
  // Only offer colors that something in the closet is actually tagged with.
  const closetColors = useMemo(
    () => PIECE_COLORS.filter((c) => closetPieces.some((p) => p.tags?.color === c.name)),
    [closetPieces],
  );

  // The piece whose tags are being edited (tap a hanger to open).
  const [tagging, setTagging] = useState<string | null>(null);
  const taggingPiece = allPieces.find((p) => p.id === tagging) ?? null;
  const [fitCheck, setFitCheck] = useState(false);

  function setTags(piece: Piece, tags: PieceTags) {
    update(allPieces.map((p) => (p.id === piece.id ? { ...p, tags } : p)));
  }

  const update = (next: Piece[]) => {
    setAllPieces(next);
    savePieces(next).catch(() => notify('Could not save your closet'));
  };

  function remove(piece: Piece) {
    if (!isWeb) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    confirmRemove(() => {
      deleteImage(piece);
      update(allPieces.filter((p) => p.id !== piece.id));
    });
  }

  return (
    <Shell wide>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* filter chips (favorites, seasons, the colors in your closet) + fit check */}
        <View style={styles.topBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flex: 1 }}
            contentContainerStyle={styles.filters}
          >
            <FilterChip
              label="♥ favorites"
              on={filters.favorite}
              onPress={() => setFilters((f) => ({ ...f, favorite: !f.favorite }))}
            />
            {SEASONS.map((s) => (
              <FilterChip
                key={s}
                label={s}
                on={filters.season === s}
                onPress={() => setFilters((f) => ({ ...f, season: f.season === s ? null : s }))}
              />
            ))}
            {closetColors.map((c) => {
              const on = filters.color === c.name;
              return (
                <Pressable
                  key={c.name}
                  onPress={() => setFilters((f) => ({ ...f, color: on ? null : c.name }))}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`Only ${c.name}`}
                  style={[styles.swatchRing, on && styles.swatchRingOn]}
                >
                  <View style={[styles.swatch, { backgroundColor: c.swatch }]} />
                </Pressable>
              );
            })}
          </ScrollView>
          <Orb
            size={46}
            variant="thin"
            label="fit.check"
            onPress={() => setFitCheck(true)}
            accessibilityLabel="Fit check: compare a listing's measurements to your fit"
            style={styles.fitOrb}
          />
        </View>
        {filtering && (
          <Text style={styles.filterNote}>
            showing {shownCount} of {closetPieces.length} ·{' '}
            <Text style={styles.link} onPress={() => setFilters(NO_FILTERS)} accessibilityRole="button">
              clear filters
            </Text>
          </Text>
        )}

        {CATEGORIES.map(({ key: category, title, singular, ringColor: tagColor }) => (
          <View key={category} style={styles.section}>
            {/* "your.tops ———— 3" heading */}
            <View style={styles.head}>
              <Text style={styles.headTitle}>your.{title}</Text>
              <View style={styles.rule} />
              <Text style={styles.count}>{byCategory[category].length}</Text>
            </View>
            <Rack
              // a new filter starts each rack back on its first page
              key={`${filters.favorite}-${filters.season}-${filters.color}`}
              items={byCategory[category]}
              title={title}
              filtered={filtering}
              singular={singular}
              tagColor={tagColor}
              wornCounts={wornCounts}
              onRemove={remove}
              onTag={(p) => setTagging(p.id)}
            />
          </View>
        ))}
        <Text style={styles.hint}>
          tap a piece to tag it (season, color, price, size){'\n'}
          {isWeb ? 'press and hold' : 'hold'} a piece to remove it
        </Text>
      </ScrollView>
      <TagSheet
        piece={taggingPiece}
        worn={taggingPiece ? (wornCounts.get(taggingPiece.id) ?? 0) : 0}
        onChange={setTags}
        onClose={() => setTagging(null)}
      />
      {/* mounted only while open, so every fit check starts with empty boxes */}
      {fitCheck && <FitCheckSheet visible pieces={closetPieces} onClose={() => setFitCheck(false)} />}
    </Shell>
  );
}

function FilterChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      style={[styles.chip, on && styles.chipOn]}
    >
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

/**
 * A chrome-gold clothes rail on two posts. It shows one rack-full of hangers at a time (3–10, depending on
 * width); any extra pieces go on further pages you swipe to or step through with the arrows underneath,
 * or "show all" lays every piece out in a grid.
 */
function Rack({
  items,
  title,
  filtered,
  singular,
  tagColor,
  wornCounts,
  onRemove,
  onTag,
}: {
  items: Piece[];
  title: string;
  /** Filters are on, so an empty rack means "nothing matches" rather than "nothing added". */
  filtered: boolean;
  singular: string;
  tagColor: string;
  wornCounts: Map<string, number>;
  onRemove: (p: Piece) => void;
  onTag: (p: Piece) => void;
}) {
  const [w, setW] = useState(0);
  const [page, setPage] = useState(0);
  // "show all": swap the one-rack-at-a-time view for a grid of every piece, so a big closet isn't 20 racks of tapping
  const [all, setAll] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const capId = 'cap' + useId().replace(/[^a-zA-Z0-9]/g, '');

  const railW = Math.max(0, w - RAIL_MARGIN * 2);
  const n = perRack(railW);
  const itemW = railW > 0 ? Math.min(ITEM_W, railW / n) : ITEM_W;
  const hangerColor = useMemo(() => hangerColors(items), [items]);
  const pages: Piece[][] = [];
  for (let i = 0; i < items.length; i += n) pages.push(items.slice(i, i + n));
  const pageCount = pages.length;
  const shownPage = Math.min(page, Math.max(0, pageCount - 1));

  const goTo = (p: number) => {
    const next = Math.max(0, Math.min(pageCount - 1, p));
    setPage(next);
    scrollRef.current?.scrollTo({ x: next * railW, animated: true });
  };

  const tagProps = { tagColor, wornCounts, singular, onTag, onRemove };

  if (all && pageCount > 1) {
    const inner = w - GRID_BORDER * 2; // the panel border eats into the row
    const cols = Math.max(3, Math.floor(inner / GRID_CELL));
    return (
      <>
        <View style={styles.grid} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
          {items.map((piece) => (
            <ClosetPiece key={piece.id} piece={piece} width={Math.floor(inner / cols)} {...tagProps} />
          ))}
        </View>
        <View style={styles.pager}>
          <Text style={styles.toggle} onPress={() => setAll(false)} accessibilityRole="button">
            back to rack
          </Text>
        </View>
      </>
    );
  }

  return (
    <>
      <View style={styles.rack} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w > 0 && (
          <Svg width={w} height={RACK_H} style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id={capId} cx="38%" cy="30%" r="70%">
                <Stop offset="0" stopColor="#FFFFFF" />
                <Stop offset="0.3" stopColor="#2BA3B3" />
                <Stop offset="0.8" stopColor="#3A2DB8" />
                <Stop offset="1" stopColor="#170B66" />
              </RadialGradient>
            </Defs>
            {/* posts + feet: black with a periwinkle core */}
            {[10, w - 10].map((x) => (
              <Line key={`p${x}`} x1={x} y1={RAIL_Y} x2={x} y2={RACK_H - 8} stroke={colors.black} strokeWidth={7} />
            ))}
            {[10, w - 10].map((x) => (
              <Line
                key={`c${x}`}
                x1={x}
                y1={RAIL_Y}
                x2={x}
                y2={RACK_H - 8}
                stroke={colors.periwinkle}
                strokeWidth={3}
              />
            ))}
            <Line
              x1={0}
              y1={RACK_H - 6}
              x2={28}
              y2={RACK_H - 6}
              stroke={colors.black}
              strokeWidth={7}
              strokeLinecap="round"
            />
            <Line
              x1={w - 28}
              y1={RACK_H - 6}
              x2={w}
              y2={RACK_H - 6}
              stroke={colors.black}
              strokeWidth={7}
              strokeLinecap="round"
            />
            {/* the rail: black outline, gold bar, pale shine */}
            <Line
              x1={6}
              y1={RAIL_Y}
              x2={w - 6}
              y2={RAIL_Y}
              stroke={colors.black}
              strokeWidth={11}
              strokeLinecap="round"
            />
            <Line
              x1={6}
              y1={RAIL_Y}
              x2={w - 6}
              y2={RAIL_Y}
              stroke={colors.gold}
              strokeWidth={6}
              strokeLinecap="round"
            />
            <Line
              x1={10}
              y1={RAIL_Y - 1.5}
              x2={w - 10}
              y2={RAIL_Y - 1.5}
              stroke="#FFF1B0"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
            {/* glossy Gabocorp orb end caps */}
            <Circle cx={8} cy={RAIL_Y} r={9} fill={colors.black} />
            <Circle cx={8} cy={RAIL_Y} r={6.5} fill={`url(#${capId})`} />
            <Circle cx={w - 8} cy={RAIL_Y} r={9} fill={colors.black} />
            <Circle cx={w - 8} cy={RAIL_Y} r={6.5} fill={`url(#${capId})`} />
          </Svg>
        )}

        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={styles.rail}
          scrollEventThrottle={32}
          onScroll={(e) => railW > 0 && setPage(Math.round(e.nativeEvent.contentOffset.x / railW))}
        >
          {railW > 0 &&
            pages.map((pagePieces, p) => (
              <View key={p} style={[styles.page, { width: railW }]}>
                {pagePieces.map((piece, j) => (
                  <ClosetPiece
                    key={piece.id}
                    piece={piece}
                    width={itemW}
                    hangerColor={hangerColor[p * n + j]}
                    {...tagProps}
                  />
                ))}
              </View>
            ))}

          {/* Pieces are added in the outfit builder and show up here automatically. */}
          {items.length === 0 && (
            <View style={styles.emptyNote}>
              <Text style={styles.emptyText}>
                {filtered ? (
                  `no ${title} match these filters.`
                ) : (
                  <>
                    nothing on this rack yet.{'\n'}add {/^[aeiou]/.test(singular) ? 'an' : 'a'} {singular} in the
                    outfit builder and it will hang here.
                  </>
                )}
              </Text>
            </View>
          )}
        </ScrollView>
      </View>

      {/* rack switcher, only when there's more than one rack-full */}
      {pageCount > 1 && (
        <View style={styles.pager}>
          <Pressable
            onPress={() => goTo(shownPage - 1)}
            disabled={shownPage === 0}
            hitSlop={12}
            accessibilityLabel="Previous rack"
          >
            <Text style={[styles.pagerArrow, shownPage === 0 && styles.pagerOff]}>‹</Text>
          </Pressable>
          <Text style={styles.pagerText}>
            rack {shownPage + 1}/{pageCount}
          </Text>
          <Pressable
            onPress={() => goTo(shownPage + 1)}
            disabled={shownPage === pageCount - 1}
            hitSlop={12}
            accessibilityLabel="Next rack"
          >
            <Text style={[styles.pagerArrow, shownPage === pageCount - 1 && styles.pagerOff]}>›</Text>
          </Pressable>
          <Text style={styles.toggle} onPress={() => setAll(true)} accessibilityRole="button">
            show all {items.length}
          </Text>
        </View>
      )}
    </>
  );
}

/**
 * One piece of clothing with its "worn" tag and size line. On the rack it hangs from a hanger; in the
 * "show all" grid it's a smaller picture with no hanger, so more fit on screen.
 */
function ClosetPiece({
  piece,
  width,
  hangerColor,
  tagColor,
  wornCounts,
  singular,
  onTag,
  onRemove,
}: {
  piece: Piece;
  width: number;
  /** Set on the rack; left out in the grid. */
  hangerColor?: string;
  tagColor: string;
  wornCounts: Map<string, number>;
  singular: string;
  onTag: (p: Piece) => void;
  onRemove: (p: Piece) => void;
}) {
  const worn = wornCounts.get(piece.id) ?? 0;
  const size = sizeSummary(piece);
  return (
    <Pressable
      onPress={() => onTag(piece)}
      onLongPress={() => onRemove(piece)}
      delayLongPress={350}
      accessibilityLabel={`${singular}, worn ${worn} ${worn === 1 ? 'time' : 'times'}${size ? `, ${size}` : ''}`}
      accessibilityHint="Tap to tag. Hold to remove."
      style={({ pressed }) => [
        styles.item,
        !hangerColor && styles.gridItem,
        { width, transform: [{ rotate: pressed ? '-3deg' : '0deg' }] },
      ]}
    >
      {hangerColor && <Hanger width={width} color={hangerColor} />}
      <Image
        source={{ uri: uriFor(piece) }}
        style={hangerColor ? [styles.garment, { width: width - 4 }] : { width: width - 12, height: GRID_IMG_H }}
        contentFit="contain"
        contentPosition={hangerColor ? 'top' : 'center'}
      />
      <View style={[styles.tag, { backgroundColor: tagColor }]}>
        {/* little color dot / heart when the piece is tagged */}
        {piece.tags?.color && <View style={[styles.dot, { backgroundColor: swatchFor(piece.tags.color) }]} />}
        <Text style={styles.tagText}>worn: {worn}</Text>
        {piece.tags?.favorite && <Text style={styles.tagHeart}>♥</Text>}
      </View>
      {size && (
        <Text style={styles.size} numberOfLines={1}>
          {size}
        </Text>
      )}
    </Pressable>
  );
}

/** Fashion Internet-style hanger whose hook curls over the rail at RAIL_Y; shrinks to fit narrower slots. */
function Hanger({ width, color }: { width: number; color: string }) {
  const scale = Math.min(1, width / ITEM_W);
  return (
    <Svg width={width} height={HANGER_H * scale} viewBox={`0 0 ${ITEM_W} ${HANGER_H}`} style={styles.hanger}>
      <Path
        d="M50 30 V24 C50 19 57 19 57 13 A7 7 0 0 0 43 12"
        stroke={color}
        strokeWidth={3.5}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M50 30 L92 48 Q95 51 91 51 H9 Q5 51 8 48 Z"
        stroke={color}
        strokeWidth={3.5}
        fill="none"
        strokeLinejoin="round"
      />
      <Path d="M47 33 L14 47" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={1.3} strokeLinecap="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 16 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  filters: { alignItems: 'center', gap: 6, paddingHorizontal: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  chipOn: { backgroundColor: colors.yellow, borderColor: colors.black },
  chipText: { fontFamily: fonts.regular, fontSize: 12, color: colors.white },
  chipTextOn: { color: colors.black },
  swatchRing: { padding: 2, borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
  swatchRingOn: { borderColor: colors.yellow },
  swatch: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.black },
  fitOrb: { marginHorizontal: 14 },
  filterNote: {
    fontFamily: fonts.thin,
    fontSize: 13,
    color: colors.gold,
    paddingHorizontal: 6,
    marginTop: -2,
    marginBottom: 8,
  },
  link: { color: colors.yellow, textDecorationLine: 'underline' },
  size: { fontFamily: fonts.regular, fontSize: 11, color: colors.white, marginTop: 4, letterSpacing: 0.3 },
  section: { marginBottom: 14 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, marginTop: 4, marginBottom: 8 },
  headTitle: { fontFamily: fonts.thin, fontSize: 20, letterSpacing: 3, color: colors.white },
  rule: { flex: 1, height: 1.5, backgroundColor: colors.gold, marginHorizontal: 10, marginTop: -2 },
  count: {
    fontFamily: fonts.regular,
    fontSize: 14,
    letterSpacing: 3,
    color: colors.gold,
    fontVariant: ['tabular-nums'],
  },
  rack: { height: RACK_H },
  rail: { marginHorizontal: RAIL_MARGIN },
  page: { flexDirection: 'row', justifyContent: 'flex-start' },
  item: { alignItems: 'center', transformOrigin: 'top' },
  hanger: { zIndex: 1 },
  garment: { height: IMG_H, marginTop: -16 },
  tag: {
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.black,
    transform: [{ rotate: '-6deg' }],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: colors.black },
  tagHeart: { fontSize: 11, color: colors.white },
  tagText: { fontFamily: fonts.caption, fontSize: 11, color: colors.white },
  emptyNote: { width: 220, justifyContent: 'center', paddingLeft: 10, paddingTop: 60 },
  emptyText: { fontFamily: fonts.thin, fontSize: 14, lineHeight: 19, color: colors.white },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 2 },
  pagerArrow: { fontFamily: fonts.regular, fontSize: 26, lineHeight: 30, color: colors.yellow },
  pagerOff: { opacity: 0.25 },
  pagerText: { fontFamily: fonts.regular, fontSize: 13, letterSpacing: 2, color: colors.gold },
  toggle: {
    fontFamily: fonts.thin,
    fontSize: 13,
    color: colors.yellow,
    textDecorationLine: 'underline',
    marginLeft: 4,
    paddingVertical: 4,
  },
  // "show all" grid: a soft panel instead of the rail, so it still reads as one category
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: GRID_BORDER,
    borderColor: colors.black,
    backgroundColor: 'rgba(42,36,120,0.55)',
  },
  gridItem: { transformOrigin: 'center' },
  hint: {
    fontFamily: fonts.thin,
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    marginTop: 2,
  },
});
