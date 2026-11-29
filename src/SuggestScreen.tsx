import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';

import { CATEGORIES, EXTRA_CATEGORIES, groupByCategory, outfitToParams } from './categories';
import { shortDate } from './dates';
import { notify } from './dialogs';
import { Orb } from './Orb';
import { logOutfitToday, saveToLookbook } from './outfits';
import { colors, fonts } from './retro';
import { Shell } from './Shell';
import {
  Outfit,
  OutfitLog,
  Piece,
  Settings,
  loadOutfitLog,
  loadPieces,
  loadSettings,
  saveSettings,
  uriFor,
} from './storage';
import { lastWornText, layerReason, SuggestContext, Suggestion, suggestOutfit, whyPicked } from './suggest';
import { seasonFor } from './tags';
import { findCity, todaysWeather, toF, Weather } from './weather';
import { WelcomeBox } from './WelcomeBox';

const isWeb = Platform.OS === 'web';
const haptics = {
  impact: () => !isWeb && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  success: () => !isWeb && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
};

/** Suggests an outfit for today's weather/season from pieces you haven't worn in a while. */
export function SuggestScreen() {
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [log, setLog] = useState<OutfitLog>({});
  const [settings, setSettings] = useState<Settings>({});
  const [weather, setWeather] = useState<Weather | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [flash, setFlash] = useState<'worn' | 'saved' | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  const byCategory = useMemo(() => groupByCategory(pieces), [pieces]);
  const ctx: SuggestContext = {
    season: seasonFor(new Date(), weather?.highC),
    highC: weather?.highC ?? null,
  };

  // Fresh closet, log, city and weather (and a fresh idea) every time the page comes into view.
  useFocusEffect(
    useCallback(() => {
      let live = true;
      (async () => {
        const [p, l, s] = await Promise.all([loadPieces(), loadOutfitLog(), loadSettings()]);
        const w = s.city ? await todaysWeather(s.city) : null;
        if (!live) return;
        setPieces(p);
        setLog(l);
        setSettings(s);
        setWeather(w);
        setLoaded(true);
        setSuggestion(
          suggestOutfit(groupByCategory(p), l, {
            season: seasonFor(new Date(), w?.highC),
            highC: w?.highC ?? null,
          }),
        );
      })();
      return () => {
        live = false;
      };
    }, []),
  );

  function another() {
    haptics.impact();
    setSuggestion((prev) => suggestOutfit(byCategory, log, ctx, prev));
  }

  // ── city / weather
  const [editingCity, setEditingCity] = useState(false);
  const [cityText, setCityText] = useState('');
  const [findingCity, setFindingCity] = useState(false);

  async function setCity() {
    if (!cityText.trim()) return;
    setFindingCity(true);
    const city = await findCity(cityText);
    if (!city) {
      setFindingCity(false);
      return notify('City not found', 'Check the spelling, or try a nearby bigger city. (This needs internet.)');
    }
    const w = await todaysWeather(city);
    const next = { ...settings, city };
    setFindingCity(false);
    setSettings(next);
    setWeather(w);
    setEditingCity(false);
    saveSettings(next).catch(() => notify('Could not save your city'));
    setSuggestion(suggestOutfit(byCategory, log, { season: seasonFor(new Date(), w?.highC), highC: w?.highC ?? null }));
  }

  // ── actions
  const outfit = (): Outfit | null => {
    if (!suggestion) return null;
    const o: Outfit = { topId: suggestion.top.id, bottomId: suggestion.bottom.id };
    for (const c of EXTRA_CATEGORIES) {
      const p = suggestion[c.key as Exclude<typeof c.key, 'top' | 'bottom'>];
      if (p) o[c.field] = p.id;
    }
    return o;
  };

  function showFlash(kind: 'worn' | 'saved') {
    haptics.success();
    setFlash(kind);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 1800);
  }

  async function wearIt() {
    const o = outfit();
    if (!o) return;
    try {
      await logOutfitToday(o);
      setLog(await loadOutfitLog());
    } catch {
      return notify('Could not log your outfit');
    }
    showFlash('worn');
  }

  async function saveIt() {
    const o = outfit();
    if (!o) return;
    let added: boolean;
    try {
      added = await saveToLookbook(o);
    } catch {
      return notify('Could not save to your saved looks');
    }
    if (!added) return notify('Already in your saved looks', 'This exact outfit is already saved.');
    showFlash('saved');
  }

  const tryIt = () => {
    const o = outfit();
    if (o) router.replace({ pathname: '/', params: outfitToParams(o) });
  };

  const extras = suggestion
    ? CATEGORIES.filter((c) => !c.required)
        .map((c) => ({ c, piece: suggestion[c.key as Exclude<typeof c.key, 'top' | 'bottom'>] }))
        .filter((x): x is { c: (typeof CATEGORIES)[number]; piece: Piece } => !!x.piece)
    : [];

  // "why.this": one line per piece, e.g. "top · not worn in 34 days · made for fall"
  const why = suggestion
    ? [
        { label: 'top', color: colors.fiPink, piece: suggestion.top, extra: [] as string[] },
        { label: 'bottom', color: colors.fiOrange, piece: suggestion.bottom, extra: [] as string[] },
        ...extras.map(({ c, piece }) => ({
          label: c.key === 'accessory' ? 'accessory' : c.title,
          color: c.ringColor,
          piece,
          extra: c.key === 'outerwear' ? [layerReason(ctx, toF)] : [],
        })),
      ].map((row) => {
        const reasons = [...row.extra, ...whyPicked(row.piece, log, ctx)];
        return { ...row, text: reasons.length ? reasons.join(' · ') : 'a fresh pick' };
      })
    : [];

  return (
    <Shell>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* "your.suggestion ————" heading */}
        <View style={styles.head}>
          <Text style={styles.headTitle}>your.suggestion</Text>
          <View style={styles.rule} />
        </View>

        {/* weather / season line */}
        {editingCity ? (
          <View style={styles.cityRow}>
            <TextInput
              value={cityText}
              onChangeText={setCityText}
              onSubmitEditing={setCity}
              placeholder="your city"
              placeholderTextColor="rgba(255,255,255,0.45)"
              autoFocus
              autoCorrect={false}
              returnKeyType="done"
              style={styles.cityInput}
              accessibilityLabel="Your city"
            />
            {findingCity ? (
              <ActivityIndicator color={colors.yellow} />
            ) : (
              <Orb size={40} variant="thin" label="set" onPress={setCity} accessibilityLabel="Set city" />
            )}
            <Pressable onPress={() => setEditingCity(false)} hitSlop={8} accessibilityRole="button">
              <Text style={styles.link}>cancel</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={styles.intro}>
            {settings.city && weather
              ? `${settings.city.name} · ${toF(weather.highC)}°/${toF(weather.lowC)}° · ${ctx.season} picks  `
              : settings.city
                ? `${settings.city.name} · no forecast right now · ${ctx.season} picks  `
                : `dressing for ${ctx.season}  `}
            <Text
              style={styles.link}
              onPress={() => {
                setCityText(settings.city?.name ?? '');
                setEditingCity(true);
              }}
              accessibilityRole="button"
            >
              {settings.city ? 'change city' : 'set your city for weather'}
            </Text>
          </Text>
        )}

        {!loaded ? null : !suggestion ? (
          <WelcomeBox
            lead="nothing to "
            highlight="suggest yet"
            body="add at least one top and one bottom in the outfit builder, and this page will put together outfits from the pieces you haven't worn in a while."
            style={styles.empty}
          />
        ) : (
          <>
            <View style={styles.outfit}>
              <SuggestDisc
                piece={suggestion.top}
                ringColor={colors.fiPink}
                label="top"
                note={lastWornText(suggestion.top, log, shortDate)}
              />

              {/* "another" sits between the two, like shuffle in the outfit builder */}
              <View style={styles.anotherRow}>
                <Orb size={56} label="another" onPress={another} accessibilityLabel="Suggest another outfit" />
              </View>

              <SuggestDisc
                piece={suggestion.bottom}
                ringColor={colors.fiOrange}
                label="bottom"
                note={lastWornText(suggestion.bottom, log, shortDate)}
              />
            </View>

            {extras.length > 0 && (
              <View style={styles.extras}>
                {extras.map(({ c, piece }) => (
                  <View key={c.key} style={styles.extra}>
                    <View style={[styles.discOuter, styles.extraOuter]}>
                      <View style={[styles.discInner, styles.extraInner, { borderColor: c.ringColor }]}>
                        <Image source={{ uri: uriFor(piece) }} style={{ width: 46, height: 46 }} contentFit="contain" />
                      </View>
                    </View>
                    <Text style={[styles.extraLabel, { color: c.ringColor }]}>
                      {c.key === 'accessory' ? 'accessory' : c.title}
                    </Text>
                    <Text style={styles.extraNote}>{lastWornText(piece, log, shortDate)}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.why}>
              <View style={styles.whyHead}>
                <Text style={styles.whyTitle}>why.this</Text>
                <View style={styles.rule} />
              </View>
              {why.map((row) => (
                <Text key={row.label} style={styles.whyLine}>
                  <Text style={[styles.whyLabel, { color: row.color }]}>{row.label}</Text> · {row.text}
                </Text>
              ))}
            </View>

            <View style={styles.actions}>
              <Orb
                size={48}
                variant="thin"
                label="try.it"
                onPress={tryIt}
                accessibilityLabel="Open this outfit in the outfit builder"
              />
              <Orb
                size={48}
                variant="thin"
                label={flash === 'worn' ? 'worn!' : 'wear.it'}
                labelColor={flash === 'worn' ? colors.yellow : colors.white}
                onPress={wearIt}
                accessibilityLabel="Log this outfit as today's outfit"
              />
              <Orb
                size={48}
                variant="thin"
                label={flash === 'saved' ? 'saved!' : 'save.it'}
                labelColor={flash === 'saved' ? colors.yellow : colors.white}
                onPress={saveIt}
                accessibilityLabel="Save this outfit to your saved looks"
              />
            </View>
          </>
        )}
      </ScrollView>
    </Shell>
  );
}

const DISC = 122;

/** Ringed portrait disc with its label and "last worn" note hanging off the right. */
function SuggestDisc({
  piece,
  ringColor,
  label,
  note,
}: {
  piece: Piece;
  ringColor: string;
  label: string;
  note: string;
}) {
  return (
    <View>
      <View style={[styles.discOuter, { width: DISC, height: DISC, borderRadius: DISC / 2 }]}>
        <View style={[styles.discInner, { borderRadius: DISC / 2, borderColor: ringColor }]}>
          <Image
            source={{ uri: uriFor(piece) }}
            style={{ width: DISC * 0.76, height: DISC * 0.76 }}
            contentFit="contain"
          />
        </View>
      </View>
      <View style={[styles.side, { left: DISC + 8 }]}>
        <Text style={[styles.sideLabel, { color: ringColor }]}>{label}</Text>
        <Text style={styles.sideNote}>{note}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 16 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, marginTop: 4 },
  headTitle: { fontFamily: fonts.thin, fontSize: 20, letterSpacing: 3, color: colors.white },
  rule: { flex: 1, height: 1.5, backgroundColor: colors.gold, marginHorizontal: 10, marginTop: -2 },
  intro: {
    fontFamily: fonts.thin,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.5,
    color: 'rgba(255,255,255,0.8)',
    paddingHorizontal: 6,
    marginTop: 4,
  },
  link: { fontFamily: fonts.thin, fontSize: 13, color: colors.yellow, textDecorationLine: 'underline' },
  cityRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6, marginTop: 6 },
  cityInput: {
    flex: 1,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.black,
    backgroundColor: colors.periwinkleDeep,
    color: colors.white,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  empty: { alignSelf: 'center', width: '100%', maxWidth: 340, marginTop: 20 },
  // disc + the labels hanging off its right side, centred as one block (left of centre on a phone,
  // so the labels fit; in the middle on a wider window)
  outfit: { alignSelf: 'center', alignItems: 'flex-start', width: DISC + 8 + 110, marginTop: 12 },
  anotherRow: { width: DISC, height: 58, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  discOuter: { backgroundColor: colors.black, padding: 6 },
  discInner: {
    flex: 1,
    borderWidth: 4,
    backgroundColor: colors.periwinkleDeep,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  side: { position: 'absolute', top: 0, bottom: 0, width: 96, justifyContent: 'center' },
  sideLabel: {
    fontFamily: fonts.caption,
    fontSize: 15,
    transform: [{ rotate: '-9deg' }],
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1.5, height: 2 },
    textShadowRadius: 0,
  },
  sideNote: { fontFamily: fonts.thin, fontSize: 13, lineHeight: 17, color: colors.white, marginTop: 4 },
  // up to 3 extras; 84px each fits a phone's content column (~270px) without spilling
  extras: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-evenly', rowGap: 10, marginTop: 14 },
  extra: { alignItems: 'center', width: 84 },
  extraOuter: { width: 66, height: 66, borderRadius: 33, padding: 4 },
  extraInner: { borderRadius: 33, borderWidth: 3 },
  extraLabel: { fontFamily: fonts.caption, fontSize: 12, marginTop: 2 },
  extraNote: { fontFamily: fonts.thin, fontSize: 11, color: colors.white, textAlign: 'center' },
  why: { marginTop: 16, paddingHorizontal: 6 },
  whyHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  whyTitle: { fontFamily: fonts.thin, fontSize: 15, letterSpacing: 3, color: colors.white },
  whyLine: { fontFamily: fonts.thin, fontSize: 13, lineHeight: 19, color: colors.white },
  whyLabel: { fontFamily: fonts.caption, fontSize: 13 },
  actions: { flexDirection: 'row', justifyContent: 'space-evenly', marginTop: 18 },
});
