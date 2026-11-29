import { ReactNode, useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { inCloset } from './categories';
import { ChoiceSheet } from './ChoiceSheet';
import { addMonths, dateKey, longDate, shortDate } from './dates';
import { confirmRemove, notify } from './dialogs';
import { costPerWearText } from './money';
import { wearStats } from './outfits';
import { colors, fonts, hardShadow } from './retro';
import { Shell } from './Shell';
import { Archived, OutfitLog, Piece, deleteImage, loadOutfitLog, loadPieces, savePieces, uriFor } from './storage';
import { WelcomeBox } from './WelcomeBox';

/** How long a piece can go unworn before it's suggested for a cleanout. */
const CLEANOUT_MONTHS = 6;
/** How many pieces the "least.worn" ranking shows. */
const LEAST_WORN_COUNT = 5;

type Row = { piece: Piece; lastWorn: string | null; added: string; worn: number };

/** "\n$2.50/wear" when the piece has a price and has been worn, else "". */
const cpwLine = (row: Row) => {
  const text = costPerWearText(row.piece.tags?.price, row.worn);
  return text ? `\n${text}` : '';
};

/** Pieces you haven't worn in 6 months (by wear.it), ready to donate or sell. */
export function CleanoutScreen() {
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

  const cutoff = dateKey(addMonths(new Date(), -CLEANOUT_MONTHS));

  const { stale, unwornYet, wornRecently, leastWorn, passedOn } = useMemo(() => {
    // Most recent day each piece was logged, and how many times it's been logged.
    const { last, count } = wearStats(log);
    const toRow = (piece: Piece): Row => ({
      piece,
      lastWorn: last.get(piece.id) ?? null,
      added: dateKey(new Date(piece.addedAt)),
      worn: count.get(piece.id) ?? 0,
    });
    const stale: Row[] = [];
    const unwornYet: Row[] = [];
    let wornRecently = 0;
    const closet = allPieces.filter(inCloset); // skips donated/sold pieces and the dev demo outfit
    for (const piece of closet) {
      const row = toRow(piece);
      if (row.lastWorn) {
        if (row.lastWorn < cutoff) stale.push(row);
        else wornRecently++;
      } else if (row.added < cutoff) {
        stale.push(row); // owned 6+ months and never worn
      } else {
        unwornYet.push(row); // new-ish; give it a chance before flagging
      }
    }
    // Longest-neglected first; never-worn counts as oldest.
    stale.sort((a, b) => (a.lastWorn ?? a.added).localeCompare(b.lastWorn ?? b.added));
    unwornYet.sort((a, b) => a.added.localeCompare(b.added));

    // Fewest wears first; ties go to whichever has gone longest without being worn (never worn = oldest).
    const leastWorn = closet
      .map(toRow)
      .sort(
        (a, b) =>
          a.worn - b.worn ||
          (a.lastWorn ?? a.added).localeCompare(b.lastWorn ?? b.added) ||
          a.piece.addedAt - b.piece.addedAt,
      )
      .slice(0, LEAST_WORN_COUNT);

    // Donated and sold pieces, most recent first.
    const passedOn = allPieces
      .filter((p) => p.archived)
      .sort((a, b) => b.archived!.at - a.archived!.at)
      .map(toRow);

    return { stale, unwornYet, wornRecently, leastWorn, passedOn };
  }, [allPieces, log, cutoff]);

  // The piece whose "what happened to it?" pop-up is open.
  const [choosing, setChoosing] = useState<Piece | null>(null);

  const update = (next: Piece[]) => {
    setAllPieces(next);
    savePieces(next).catch(() => notify('Could not save your closet'));
  };

  /** Donated / sold: out of the closet, but kept for the calendar and stats. `undefined` restores it. */
  function setArchived(piece: Piece, archived: Archived | undefined) {
    setChoosing(null);
    update(allPieces.map((p) => (p.id === piece.id ? { ...p, archived } : p)));
  }

  function remove(piece: Piece) {
    setChoosing(null);
    // Let the pop-up finish closing first: iOS won't show the confirm sheet over a closing modal.
    setTimeout(
      () =>
        confirmRemove(() => {
          deleteImage(piece);
          update(allPieces.filter((p) => p.id !== piece.id));
        }),
      350,
    );
  }

  const realCount = stale.length + unwornYet.length + wornRecently;
  const donated = passedOn.filter((r) => r.piece.archived?.as === 'donated').length;
  const sold = passedOn.length - donated;

  return (
    <Shell wide>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <Text style={styles.headTitle}>closet.cleanout</Text>
          <View style={styles.rule} />
        </View>

        {/* big count, Gabocorp heavy italic */}
        <View style={styles.tally}>
          <Text style={[styles.tallyNumber, hardShadow]}>{stale.length}</Text>
          <Text style={styles.tallyText}>
            {stale.length === 1 ? 'piece hasn’t' : 'pieces haven’t'} been worn{'\n'}in {CLEANOUT_MONTHS} months
          </Text>
        </View>
        {realCount > 0 && (
          <Text style={styles.tallySub}>
            {wornRecently} worn since {longDate(cutoff)}
          </Text>
        )}

        {leastWorn.length > 0 && (
          <>
            <SectionHeading
              title="least.worn"
              hint={`your ${leastWorn.length === 1 ? 'least-worn piece' : `${leastWorn.length} least-worn pieces`}`}
            />
            <View style={styles.grid}>
              {leastWorn.map((row, i) => (
                <PieceDisc
                  key={row.piece.id}
                  row={row}
                  size={SMALL_DISC}
                  rank={i + 1}
                  ringColor={colors.fiOrange}
                  caption={`worn: ${row.worn}
${row.lastWorn ? `last ${shortDate(row.lastWorn)}` : 'never worn'}${cpwLine(row)}`}
                  onPress={() => setChoosing(row.piece)}
                />
              ))}
            </View>
          </>
        )}

        {stale.length > 0 ? (
          <>
            <SectionHeading title="time.to.go" hint="tap a piece once it’s donated or sold" />
            <Grid rows={stale} limit={8} itemWidth={DISC + 24}>
              {(row) => (
                <PieceDisc
                  key={row.piece.id}
                  row={row}
                  ringColor={colors.fiPink}
                  caption={
                    (row.lastWorn
                      ? `last worn\n${longDate(row.lastWorn)}`
                      : `never worn\nadded ${longDate(row.added)}`) + cpwLine(row)
                  }
                  onPress={() => setChoosing(row.piece)}
                />
              )}
            </Grid>
          </>
        ) : (
          <WelcomeBox
            lead="your closet is "
            highlight="all clear"
            body={
              realCount === 0
                ? `add clothes to your closet and log outfits with wear.it. anything you don’t wear for ${CLEANOUT_MONTHS} months shows up here.`
                : `everything has been worn in the last ${CLEANOUT_MONTHS} months. pieces you stop wearing will show up here.`
            }
            style={styles.allClear}
          />
        )}

        {unwornYet.length > 0 && (
          <>
            <SectionHeading title="not.worn.yet" hint={`flagged after ${CLEANOUT_MONTHS} months unworn`} />
            <Grid rows={unwornYet} limit={6} itemWidth={DISC + 24}>
              {(row) => (
                <PieceDisc
                  key={row.piece.id}
                  row={row}
                  ringColor={colors.fiTeal}
                  caption={`added ${shortDate(row.added)}\nflags ${shortDate(dateKey(addMonths(new Date(row.piece.addedAt), CLEANOUT_MONTHS)))}`}
                />
              )}
            </Grid>
          </>
        )}

        {passedOn.length > 0 && (
          <>
            <SectionHeading
              title="passed.on"
              hint={`${[donated && `${donated} donated`, sold && `${sold} sold`].filter(Boolean).join(' · ')} · tap to restore`}
            />
            <Grid rows={passedOn} limit={6} itemWidth={SMALL_DISC + 24}>
              {(row) => (
                <PieceDisc
                  key={row.piece.id}
                  row={row}
                  size={SMALL_DISC}
                  ringColor={colors.fiPurple}
                  caption={`${row.piece.archived!.as} ${shortDate(dateKey(new Date(row.piece.archived!.at)))}\nworn ${row.worn}×${cpwLine(row)}`}
                  onPress={() => setChoosing(row.piece)}
                />
              )}
            </Grid>
          </>
        )}
      </ScrollView>

      {/* "what happened to it?" for closet pieces; "restore / delete" for ones already passed on */}
      <ChoiceSheet
        visible={!!choosing}
        title={choosing?.archived ? `${choosing.archived.as} piece` : 'what happened to it?'}
        choices={
          !choosing
            ? []
            : choosing.archived
              ? [
                  {
                    label: 'restore',
                    accessibilityLabel: 'Put it back in the closet',
                    onPress: () => setArchived(choosing, undefined),
                  },
                  { label: 'delete', accessibilityLabel: 'Delete it for good', onPress: () => remove(choosing) },
                ]
              : [
                  {
                    label: 'donated',
                    accessibilityLabel: 'Mark as donated',
                    onPress: () => setArchived(choosing, { as: 'donated', at: Date.now() }),
                  },
                  {
                    label: 'sold',
                    accessibilityLabel: 'Mark as sold',
                    onPress: () => setArchived(choosing, { as: 'sold', at: Date.now() }),
                  },
                  { label: 'remove', accessibilityLabel: 'Remove from closet', onPress: () => remove(choosing) },
                ]
        }
        onCancel={() => setChoosing(null)}
      />
    </Shell>
  );
}

/**
 * Wrapping grid of discs that shows about `limit` and a "show all" link, so a big closet stays tidy.
 * The limit is rounded up to fill whole rows, so a wide window never leaves one disc alone on a row.
 */
function Grid({
  rows,
  limit: minimum,
  itemWidth,
  children,
}: {
  rows: Row[];
  limit: number;
  itemWidth: number;
  children: (row: Row) => ReactNode;
}) {
  const [all, setAll] = useState(false);
  const [width, setWidth] = useState(0);
  const perRow = Math.max(1, Math.floor(width / itemWidth));
  const limit = Math.ceil(minimum / perRow) * perRow;
  const shown = all ? rows : rows.slice(0, limit);
  return (
    <>
      <View style={styles.grid} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {shown.map(children)}
      </View>
      {rows.length > limit && (
        <Text style={styles.more} onPress={() => setAll(!all)} accessibilityRole="button">
          {all ? 'show less' : `show all ${rows.length}`}
        </Text>
      )}
    </>
  );
}

function SectionHeading({ title, hint }: { title: string; hint: string }) {
  return (
    <View style={styles.sectionHead}>
      <View style={styles.sectionRow}>
        <Text style={[styles.sectionTitle, hardShadow]}>{title}</Text>
        <View style={styles.rule} />
      </View>
      <Text style={styles.sectionHint}>{hint}</Text>
    </View>
  );
}

const DISC = 104;
const SMALL_DISC = 84;

/** Small ringed portrait disc with a caption underneath, and an optional yellow rank badge. */
function PieceDisc({
  row,
  ringColor,
  caption,
  onPress,
  size = DISC,
  rank,
}: {
  row: Row;
  ringColor: string;
  caption: string;
  onPress?: () => void;
  size?: number;
  rank?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${row.piece.category}, ${caption.replace('\n', ', ')}`}
      style={({ pressed }) => [
        styles.item,
        { width: size + (rank != null ? 8 : 24), transform: [{ scale: pressed ? 0.94 : 1 }] },
      ]}
    >
      <View style={[styles.discOuter, { width: size, height: size, borderRadius: size / 2 }]}>
        <View style={[styles.discInner, { borderRadius: size / 2, borderColor: ringColor }]}>
          <Image
            source={{ uri: uriFor(row.piece) }}
            style={{ width: size * 0.74, height: size * 0.74 }}
            contentFit="contain"
          />
        </View>
        {rank != null && (
          <View style={styles.rank}>
            <Text style={styles.rankText}>{rank}</Text>
          </View>
        )}
      </View>
      <Text style={styles.caption}>{caption}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 20 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, marginTop: 4 },
  headTitle: { fontFamily: fonts.thin, fontSize: 20, letterSpacing: 3, color: colors.white },
  rule: { flex: 1, height: 1.5, backgroundColor: colors.gold, marginHorizontal: 10, marginTop: -2 },
  tally: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, paddingHorizontal: 6 },
  tallyNumber: { fontFamily: fonts.heavyItalic, fontSize: 56, lineHeight: 64, color: colors.yellow },
  tallyText: { flex: 1, fontFamily: fonts.thin, fontSize: 17, lineHeight: 23, color: colors.white },
  tallySub: {
    fontFamily: fonts.regular,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.gold,
    paddingHorizontal: 6,
    marginTop: 2,
  },
  sectionHead: { marginTop: 22, marginBottom: 10, paddingHorizontal: 6 },
  sectionRow: { flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { fontFamily: fonts.heavyItalic, fontSize: 20, color: colors.white, letterSpacing: -0.3 },
  sectionHint: {
    fontFamily: fonts.thin,
    fontSize: 13,
    letterSpacing: 0.5,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-evenly', rowGap: 16 },
  more: {
    fontFamily: fonts.thin,
    fontSize: 14,
    color: colors.yellow,
    textDecorationLine: 'underline',
    textAlign: 'center',
    marginTop: 12,
  },
  item: { alignItems: 'center', width: 128 },
  discOuter: { backgroundColor: colors.black, padding: 5 },
  discInner: {
    flex: 1,
    borderWidth: 3,
    backgroundColor: colors.periwinkleDeep,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rank: {
    position: 'absolute',
    top: -4,
    left: -4,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.yellow,
    borderWidth: 2.5,
    borderColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: { fontFamily: fonts.heavyItalic, fontSize: 14, lineHeight: 18, color: colors.black },
  caption: {
    fontFamily: fonts.thin,
    fontSize: 13,
    lineHeight: 17,
    color: colors.white,
    textAlign: 'center',
    marginTop: 6,
  },
  allClear: { marginTop: 22, alignSelf: 'center', width: '100%', maxWidth: 340 },
});
