import { useCallback, useMemo, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { CATEGORIES, sameOutfit } from './categories';
import { dateKey, dotDate, monthGrid, monthName, shortDate } from './dates';
import { confirmDestructive } from './dialogs';
import { addExampleOutfitOnce } from './example';
import { Orb } from './Orb';
import { pickOutfit, wearStats } from './outfits';
import { colors, fonts, hardShadow } from './retro';
import { Shell } from './Shell';
import { Category, Outfit, OutfitLog, Piece, loadOutfitLog, loadPieces, saveOutfitLog, uriFor } from './storage';
import { WelcomeBox } from './WelcomeBox';

const WEEKDAY_LETTERS = ['s', 'm', 't', 'w', 't', 'f', 's'];

/** Month grid of ringed day-discs; tap a day to see the outfit you logged with wear.it. */
export function CalendarScreen() {
  const todayKey = dateKey(new Date());
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selected, setSelected] = useState(todayKey);
  const [pieces, setPieces] = useState<Map<string, Piece>>(new Map());
  const [log, setLog] = useState<OutfitLog>({});
  const [gridWidth, setGridWidth] = useState(0);

  // Planning mode: the outfit builder's wear.it → "another day" sends the outfit here (?plan=1&top=…),
  // and the next day tapped gets it.
  const params = useLocalSearchParams<Partial<Record<Category | 'plan', string>>>();
  const incoming =
    params.plan && params.top && params.bottom ? CATEGORIES.map((c) => params[c.key] ?? '').join('|') : '';
  const [planning, setPlanning] = useState<Outfit | null>(null);
  const [justPlanned, setJustPlanned] = useState<string | null>(null);

  // Re-read the saved closet and outfit log every time this page comes into view, so outfits
  // logged with wear.it and pieces changed on other pages always show up here.
  useFocusEffect(
    useCallback(() => {
      const load = () =>
        Promise.all([loadPieces(), loadOutfitLog()]).then(([p, l]) => {
          setPieces(new Map(p.map((piece) => [piece.id, piece])));
          setLog(l);
        });
      // Dev only: add the example Nov 20 outfit the first time, then reload so it shows.
      addExampleOutfitOnce()
        .catch(() => false)
        .then(load);
      if (incoming) {
        const ids = incoming.split('|');
        const outfit: Outfit = { topId: ids[0], bottomId: ids[1] };
        CATEGORIES.forEach((c, i) => {
          if (!c.required && ids[i]) outfit[c.field] = ids[i];
        });
        setPlanning(outfit);
        setJustPlanned(null);
        router.setParams({
          plan: undefined,
          top: undefined,
          bottom: undefined,
          outerwear: undefined,
          shoes: undefined,
          accessory: undefined,
        });
      }
    }, [incoming]),
  );

  function planOn(day: string) {
    if (!planning) return;
    const outfit = planning;
    const save = () => {
      const next = { ...log, [day]: pickOutfit(outfit) };
      setLog(next);
      saveOutfitLog(next);
      setPlanning(null);
      setSelected(day);
      setJustPlanned(day);
    };
    const existing = log[day];
    if (existing && !sameOutfit(existing, outfit)) {
      confirmDestructive(`${shortDate(day)} already has an outfit. Replace it?`, 'Replace Outfit', save);
    } else save();
  }

  const cells = useMemo(() => monthGrid(month.year, month.month), [month]);
  const cell = Math.floor(gridWidth / 7);

  const shiftMonth = (delta: number) =>
    setMonth(({ year, month: m }) => {
      const d = new Date(year, m + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });

  const entry = log[selected];
  const isFuture = (key: string) => key > todayKey;
  // How many days each piece has been logged, across the whole calendar.
  const wornCount = useMemo(() => wearStats(log).count, [log]);

  function clearDay() {
    confirmDestructive(`Clear the outfit logged for ${shortDate(selected)}?`, 'Clear Outfit', () => {
      const next = { ...log };
      delete next[selected];
      setLog(next);
      saveOutfitLog(next);
    });
  }

  return (
    <Shell>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* planning banner: the outfit waiting for a day */}
        {planning && (
          <View style={styles.planBox}>
            <View style={styles.planDiscs}>
              {CATEGORIES.filter((c) => planning[c.field]).map((c) => {
                const p = pieces.get(planning[c.field]!);
                return (
                  <View key={c.key} style={[styles.planDisc, { borderColor: c.ringColor }]}>
                    {p && <Image source={{ uri: uriFor(p) }} style={styles.planImg} contentFit="contain" />}
                  </View>
                );
              })}
            </View>
            <Text style={[styles.planTitle, hardShadow]}>tap the day you&apos;ll wear this</Text>
            <Pressable onPress={() => setPlanning(null)} hitSlop={8} accessibilityRole="button">
              <Text style={styles.planCancel}>cancel</Text>
            </Pressable>
          </View>
        )}

        {/* "your.calendar ————" heading */}
        <View style={styles.head}>
          <Text style={styles.headTitle}>your.calendar</Text>
          <View style={styles.rule} />
        </View>

        {/* month switcher: Gabocorp orbs either side of a heavy italic month */}
        <View style={styles.monthRow}>
          <Orb
            size={40}
            variant="thin"
            label="prev"
            onPress={() => shiftMonth(-1)}
            accessibilityLabel="Previous month"
          />
          <View style={styles.monthTitle}>
            <Text style={[styles.monthName, hardShadow]}>{monthName(month.month)}</Text>
            <Text style={styles.year}>{month.year}</Text>
          </View>
          <Orb size={40} variant="thin" label="next" onPress={() => shiftMonth(1)} accessibilityLabel="Next month" />
        </View>

        <View onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
          <View style={styles.week}>
            {WEEKDAY_LETTERS.map((d, i) => (
              <Text key={i} style={[styles.weekday, { width: cell }]}>
                {d}
              </Text>
            ))}
          </View>

          {cell > 0 && (
            <View style={styles.grid}>
              {cells.map((key, i) => {
                if (!key) return <View key={`pad${i}`} style={{ width: cell, height: cell }} />;
                const day = Number(key.slice(8));
                const worn = log[key] && pieces.get(log[key].topId);
                const isSelected = key === selected;
                const isToday = key === todayKey;
                const disc = cell - 4;
                return (
                  <Pressable
                    key={key}
                    onPress={() => (planning ? planOn(key) : setSelected(key))}
                    accessibilityRole="button"
                    accessibilityLabel={`${planning ? 'wear it on ' : ''}${dotDate(key)}${
                      log[key] ? (isFuture(key) ? ', outfit planned' : ', outfit logged') : ''
                    }`}
                    accessibilityState={{ selected: isSelected }}
                    style={({ pressed }) => [
                      styles.cell,
                      { width: cell, height: cell, transform: [{ scale: pressed ? 0.9 : 1 }] },
                    ]}
                  >
                    {/* black ring → coloured ring → deep periwinkle disc, like the closet circles */}
                    <View style={[styles.dayOuter, { width: disc, height: disc, borderRadius: disc / 2 }]}>
                      <View
                        style={[
                          styles.dayInner,
                          {
                            borderRadius: disc / 2,
                            borderColor: isSelected
                              ? colors.teal
                              : isToday
                                ? colors.yellow
                                : log[key]
                                  ? isFuture(key)
                                    ? colors.fiPurple
                                    : colors.fiPink
                                  : planning
                                    ? 'rgba(255,255,255,0.25)'
                                    : 'transparent',
                            borderWidth: isSelected ? 3 : 2,
                            // planned (future) outfits get a dashed ring
                            borderStyle: log[key] && isFuture(key) && !isSelected ? 'dashed' : 'solid',
                          },
                        ]}
                      >
                        {worn ? (
                          <Image
                            source={{ uri: uriFor(worn) }}
                            style={{ width: disc * 0.62, height: disc * 0.62 }}
                            contentFit="contain"
                          />
                        ) : (
                          <Text style={[styles.dayNum, isToday && { color: colors.yellow }]}>{day}</Text>
                        )}
                      </View>
                    </View>
                    {worn && (
                      <Text style={[styles.dayBadge, isFuture(key) && { backgroundColor: colors.fiPurple }]}>
                        {day}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        {/* selected day */}
        <View style={styles.detailHead}>
          <Text style={[styles.detailTitle, hardShadow]}>{dotDate(selected)}</Text>
          {entry && isFuture(selected) && <Text style={styles.plannedTag}>planned</Text>}
          <View style={styles.rule} />
          {entry && (
            <Orb
              size={36}
              variant="thin"
              label="clear"
              onPress={clearDay}
              accessibilityLabel="Clear this day's outfit"
            />
          )}
        </View>

        {justPlanned === selected && entry && (
          <Text style={styles.plannedNote}>
            {isFuture(selected) ? `planned for ${shortDate(selected)}!` : `logged for ${shortDate(selected)}!`}
          </Text>
        )}

        {entry ? (
          <View style={styles.outfit}>
            {/* top stacked over bottom, then any extras (outerwear, shoes, accessory) a little smaller */}
            {CATEGORIES.filter((c) => entry[c.field]).map((c) => (
              <OutfitDisc
                key={c.key}
                piece={pieces.get(entry[c.field]!)}
                ringColor={c.ringColor}
                label={c.required ? c.singular : c.key}
                worn={wornCount.get(entry[c.field]!) ?? 0}
                size={c.required ? 118 : 86}
              />
            ))}
          </View>
        ) : (
          <WelcomeBox
            lead={isFuture(selected) ? 'nothing planned for ' : 'nothing worn on '}
            highlight={shortDate(selected)}
            body={
              selected === todayKey
                ? 'pick your outfit in the closet and press wear.it to log it for today.'
                : isFuture(selected)
                  ? 'make an outfit in the outfit builder, press wear.it, choose another.day and tap this date.'
                  : 'no outfit was logged for this day. outfits are logged with wear.it on the day you wear them.'
            }
            style={styles.empty}
          />
        )}
      </ScrollView>
    </Shell>
  );
}

/** Mini version of the closet's ringed portrait disc. */
function OutfitDisc({
  piece,
  ringColor,
  label,
  worn,
  size = 118,
}: {
  piece: Piece | undefined;
  ringColor: string;
  label: string;
  /** Total days this piece has been logged. */
  worn: number;
  size?: number;
}) {
  return (
    <View style={styles.outfitItem}>
      <View style={[styles.dayOuter, { width: size, height: size, borderRadius: size / 2, padding: 5 }]}>
        <View style={[styles.dayInner, { borderRadius: size / 2, borderColor: ringColor, borderWidth: 3 }]}>
          {piece ? (
            <Image
              source={{ uri: uriFor(piece) }}
              style={{ width: size * 0.78, height: size * 0.78 }}
              contentFit="contain"
            />
          ) : (
            <Text style={styles.gone}>removed from{'\n'}closet</Text>
          )}
        </View>
      </View>
      {/* label + worn count hang off the right so the disc itself stays centred */}
      <View style={[styles.outfitSide, { left: size + 8 }]}>
        <Text style={[styles.outfitLabel, { color: ringColor }]}>{label}</Text>
        <Text style={styles.wornCount} accessibilityLabel={`worn ${worn} ${worn === 1 ? 'time' : 'times'}`}>
          <Text style={styles.wornWord}>worn: </Text>
          <Text style={styles.wornNumber}>{worn}</Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 16 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, marginTop: 4 },
  headTitle: { fontFamily: fonts.thin, fontSize: 20, letterSpacing: 3, color: colors.white },
  rule: { flex: 1, height: 1.5, backgroundColor: colors.gold, marginHorizontal: 10, marginTop: -2 },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 8,
  },
  monthTitle: { alignItems: 'center' },
  monthName: { fontFamily: fonts.heavyItalic, fontSize: 26, color: colors.white, letterSpacing: -0.5 },
  year: { fontFamily: fonts.regular, fontSize: 14, letterSpacing: 4, color: colors.gold, marginTop: -4 },
  week: { flexDirection: 'row', marginBottom: 2 },
  weekday: { fontFamily: fonts.regular, fontSize: 13, letterSpacing: 1, color: colors.gold, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { alignItems: 'center', justifyContent: 'center' },
  dayOuter: { backgroundColor: colors.black, padding: 2 },
  dayInner: {
    flex: 1,
    backgroundColor: colors.periwinkleDeep,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  dayNum: { fontFamily: fonts.regular, fontSize: 14, color: colors.white, marginTop: 2 },
  dayBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    fontFamily: fonts.caption,
    fontSize: 10,
    color: colors.white,
    backgroundColor: colors.fiPink,
    borderRadius: 7,
    overflow: 'hidden',
    paddingHorizontal: 3,
    minWidth: 14,
    textAlign: 'center',
  },
  detailHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 10,
    paddingHorizontal: 6,
    minHeight: 36,
  },
  detailTitle: { fontFamily: fonts.heavyItalic, fontSize: 22, color: colors.white, letterSpacing: -0.5 },
  outfit: { alignItems: 'center', gap: 14 },
  outfitItem: { justifyContent: 'center' },
  outfitSide: { position: 'absolute', alignItems: 'flex-start', width: 90 },
  wornCount: { marginTop: 4 },
  wornWord: { fontFamily: fonts.thin, fontSize: 14, letterSpacing: 1, color: colors.white },
  // Plain system font (San Francisco on iPhone) for the number.
  wornNumber: { fontSize: 15, fontWeight: '600', color: colors.yellow },
  outfitLabel: {
    fontFamily: fonts.caption,
    fontSize: 15,
    transform: [{ rotate: '-9deg' }],
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1.5, height: 2 },
    textShadowRadius: 0,
  },
  gone: { fontFamily: fonts.thin, fontSize: 12, color: colors.white, textAlign: 'center' },
  empty: { alignSelf: 'center', width: '100%', maxWidth: 340 },
  planBox: {
    alignItems: 'center',
    padding: 10,
    marginBottom: 6,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.black,
    backgroundColor: colors.periwinkleDeep,
  },
  planDiscs: { flexDirection: 'row', gap: 4 },
  planDisc: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2.5,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  planImg: { width: 32, height: 32 },
  planTitle: { fontFamily: fonts.heavyItalic, fontSize: 17, color: colors.white, marginTop: 6 },
  planCancel: {
    fontFamily: fonts.thin,
    fontSize: 13,
    color: colors.yellow,
    textDecorationLine: 'underline',
    marginTop: 2,
  },
  plannedTag: {
    fontFamily: fonts.caption,
    fontSize: 11,
    color: colors.white,
    backgroundColor: colors.fiPurple,
    borderRadius: 8,
    overflow: 'hidden',
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginLeft: 8,
  },
  plannedNote: { fontFamily: fonts.thin, fontSize: 14, color: colors.yellow, textAlign: 'center', marginBottom: 8 },
});
