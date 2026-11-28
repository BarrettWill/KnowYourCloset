// Picks an outfit from pieces you haven't worn in a while, that suit today.
//
// Priority, strongest first:
//   1. season  — pieces tagged for another season are left out (if anything else is available)
//   2. color   — colors that suit the season are favored strongly
//   3. favorite — a gentle nudge
// On top of that, the longer a piece has gone unworn, the likelier it is to come up.
import { dateKey, keyToDate } from './dates';
import { wearStats } from './outfits';
import type { Category, OutfitLog, Piece, Season } from './storage';
import { NEUTRALS, colorSuits, seasonFits } from './tags';

/** Never-worn pieces count as this many days unworn: high priority, without drowning everything else. */
const NEVER_WORN_DAYS = 120;
/** Pieces worn this recently are only suggested if there's nothing else. */
const REST_DAYS = 2;
/** Don't suggest a top + bottom you wore together within this many days. */
const PAIR_REST_DAYS = 14;
/** Below this high (°C) a jacket/coat is added when you have one. */
const COLD_C = 15;

const SEASON_WEIGHT = 8;
const COLOR_WEIGHT = 4;
const FAVORITE_WEIGHT = 1.5;

export type Suggestion = { top: Piece; bottom: Piece } & Partial<Record<Exclude<Category, 'top' | 'bottom'>, Piece>>;

export type SuggestContext = {
  season: Season;
  /** Today's high in °C, when known. */
  highC: number | null;
};

const DAY = 24 * 60 * 60 * 1000;
const daysSince = (key: string, today: Date) =>
  Math.round((keyToDate(dateKey(today)).getTime() - keyToDate(key).getTime()) / DAY);

/**
 * A random outfit weighted toward what suits today and what hasn't been worn lately.
 * `avoid` is the previous suggestion, so "another" always gives you something different when it can.
 */
export function suggestOutfit(
  byCategory: Record<Category, Piece[]>,
  log: OutfitLog,
  ctx: SuggestContext,
  avoid?: Suggestion | null,
): Suggestion | null {
  const { top: tops, bottom: bottoms } = byCategory;
  if (!tops.length || !bottoms.length) return null;
  const today = new Date();
  const { last } = wearStats(log);
  const unworn = (p: Piece) => {
    const day = last.get(p.id);
    return day ? daysSince(day, today) : NEVER_WORN_DAYS;
  };

  const recentPairs = new Set(
    Object.entries(log)
      .filter(([day]) => daysSince(day, today) < PAIR_REST_DAYS)
      .map(([, e]) => `${e.topId}|${e.bottomId}`),
  );

  /** Keep only the pieces passing `test`, unless that would leave nothing. */
  const prefer = (pool: Piece[], test: (p: Piece) => boolean) => {
    const kept = pool.filter(test);
    return kept.length ? kept : pool;
  };

  const weight = (p: Piece) =>
    Math.pow(unworn(p) + 1, 1.5) *
    (seasonFits(p, ctx.season) ? SEASON_WEIGHT : 1) *
    (colorSuits(p, ctx.season) ? COLOR_WEIGHT : 1) *
    (p.tags?.favorite ? FAVORITE_WEIGHT : 1);

  const pick = (pieces: Piece[], exclude?: string): Piece | undefined => {
    if (!pieces.length) return undefined;
    let pool = prefer(pieces, (p) => seasonFits(p, ctx.season)); // tier 1
    pool = prefer(pool, (p) => p.id !== exclude);
    pool = prefer(pool, (p) => unworn(p) >= REST_DAYS);
    const weights = pool.map(weight); // tiers 2 and 3, plus time since last worn
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  };

  let best: Suggestion | null = null;
  for (let attempt = 0; attempt < 12; attempt++) {
    // Change at least one piece from the last suggestion: alternate which side must change.
    const changeTop = !avoid || attempt % 2 === 0 || bottoms.length < 2;
    const top = pick(tops, avoid && changeTop ? avoid.top.id : undefined)!;
    const bottom = pick(bottoms, avoid && !changeTop ? avoid.bottom.id : undefined)!;
    best = { top, bottom };
    const same = avoid && top.id === avoid.top.id && bottom.id === avoid.bottom.id;
    if (!same && !recentPairs.has(`${top.id}|${bottom.id}`)) break;
  }
  if (!best) return null;

  // Extras: shoes whenever you have some, outerwear when it's cold, an accessory now and then.
  const cold = ctx.highC != null ? ctx.highC < COLD_C : ctx.season === 'winter' || ctx.season === 'fall';
  best.shoes = pick(byCategory.shoes);
  if (cold) best.outerwear = pick(byCategory.outerwear);
  if (Math.random() < 0.5) best.accessory = pick(byCategory.accessory);
  return best;
}

/**
 * Plain-language reasons a piece came up, strongest first: "not worn in 34 days", "made for fall",
 * "olive suits fall", "a favorite". Mirrors what suggestOutfit weighs.
 */
export function whyPicked(piece: Piece, log: OutfitLog, ctx: SuggestContext): string[] {
  const reasons: string[] = [];
  const day = wearStats(log).last.get(piece.id);
  if (!day) reasons.push('never worn yet');
  else {
    const days = daysSince(day, new Date());
    if (days >= REST_DAYS) reasons.push(`not worn in ${days} days`);
  }
  if (piece.tags?.seasons?.includes(ctx.season)) reasons.push(`made for ${ctx.season}`);
  const color = piece.tags?.color;
  if (color && colorSuits(piece, ctx.season)) {
    reasons.push(NEUTRALS.includes(color) ? `${color} goes with anything` : `${color} suits ${ctx.season}`);
  }
  if (piece.tags?.favorite) reasons.push('a favorite');
  return reasons;
}

/** Why a coat or jacket was added: "a layer for a 52° high", or the season when there's no forecast. */
export function layerReason(ctx: SuggestContext, toF: (c: number) => number): string {
  return ctx.highC != null ? `a layer for a ${toF(ctx.highC)}° high` : `a layer for ${ctx.season}`;
}

/** "last worn nov 3" / "never worn yet" */
export function lastWornText(piece: Piece, log: OutfitLog, shortDate: (key: string) => string): string {
  const day = wearStats(log).last.get(piece.id);
  return day ? `last worn ${shortDate(day)}` : 'never worn yet';
}
