// Size guide: flat-lay garment measurements, in inches, for the categories that have them,
// plus "my fit" (the average of the pieces you've marked as fitting well) for fit check.
import type { Category, Measurement, Piece } from './storage';

export type SizeField = {
  key: Measurement;
  label: string;
  /** Few-letter label for tight spots like the rack tag. */
  short: string;
  hint: string;
  /** Whether a bigger number means longer or wider; used for "1 in wider than your fit". */
  kind: 'length' | 'width';
};

export const SIZE_GUIDE: Partial<Record<Category, SizeField[]>> = {
  top: [
    { key: 'length', label: 'length', short: 'len', hint: 'top of the shoulder, by the collar, to the hem', kind: 'length' },
    { key: 'pitToPit', label: 'pit to pit', short: 'p2p', hint: 'laid flat, armpit to armpit', kind: 'width' },
    { key: 'sleeve', label: 'sleeve', short: 'slv', hint: 'shoulder seam to the cuff', kind: 'length' },
  ],
  bottom: [
    {
      key: 'outseam',
      label: 'outseam',
      short: 'out',
      hint: 'top of the waistband to the hem, along the side',
      kind: 'length',
    },
    { key: 'inseam', label: 'inseam', short: 'ins', hint: 'crotch seam to the hem', kind: 'length' },
    { key: 'waist', label: 'waist', short: 'w', hint: 'laid flat, straight across the waistband', kind: 'width' },
    { key: 'legOpening', label: 'leg opening', short: 'leg', hint: 'laid flat, straight across the hem', kind: 'width' },
  ],
};

/** The two measurements shown on the rack: width × length, the way sellers usually list them. */
const RACK_SUMMARY: Partial<Record<Category, [Measurement, Measurement]>> = {
  top: ['pitToPit', 'length'],
  bottom: ['waist', 'inseam'],
};

const fieldFor = (category: Category, key: Measurement) => SIZE_GUIDE[category]?.find((f) => f.key === key);

/** Short size line for the rack tag: "21 × 28″" (pit to pit × length), "p2p 21″" when only one is known. */
export function sizeSummary(piece: Piece): string | null {
  const keys = RACK_SUMMARY[piece.category];
  const m = piece.tags?.measurements;
  if (!keys || !m) return null;
  const [a, b] = keys.map((k) => m[k]);
  if (a != null && b != null) return `${a} × ${b}″`;
  const only = a != null ? keys[0] : b != null ? keys[1] : null;
  if (!only) return null;
  return `${fieldFor(piece.category, only)?.short} ${m[only]}″`;
}

export type FitProfile = Partial<Record<Measurement, { value: number; count: number }>>;

/** Your fit for a category: each measurement averaged over the pieces marked "fits me well". */
export function fitProfile(pieces: Piece[], category: Category): FitProfile {
  const fields = SIZE_GUIDE[category] ?? [];
  const profile: FitProfile = {};
  const fitting = pieces.filter((p) => p.category === category && p.tags?.fitsWell);
  for (const f of fields) {
    const values = fitting.map((p) => p.tags?.measurements?.[f.key]).filter((v): v is number => v != null);
    if (values.length) {
      const avg = values.reduce((s, v) => s + v, 0) / values.length;
      profile[f.key] = { value: Math.round(avg * 4) / 4, count: values.length }; // nearest ¼ inch
    }
  }
  return profile;
}

/** How close a listing's measurement is to your fit. */
export type FitVerdict = { text: string; tone: 'match' | 'close' | 'off' };

/** Within this many inches counts as the same; within CLOSE is "close". */
const MATCH_IN = 0.5;
const CLOSE_IN = 1.5;

/**
 * "1 in wider than your fit (21″)", "about the same as your fit (16″)".
 * Widths here are laid flat (half the way around). Listings often give the full measurement instead
 * ("32 waist", "42 chest"), so a width about double yours is halved before comparing, and the text says so.
 */
export function compareToFit(field: SizeField, listing: number, mine: number): FitVerdict {
  const ratio = listing / mine;
  if (field.kind === 'width' && ratio > 1.7 && ratio < 2.3) {
    const flat = Math.round((listing / 2) * 4) / 4;
    const v = compareToFit(field, flat, mine);
    return { ...v, text: `looks like a full measurement, so halved to ${flat}″: ${v.text}` };
  }
  const diff = Math.round((listing - mine) * 4) / 4;
  const abs = Math.abs(diff);
  if (abs < MATCH_IN) return { text: `about the same as your fit (${mine}″)`, tone: 'match' };
  const dir = field.kind === 'width' ? (diff > 0 ? 'wider' : 'narrower') : diff > 0 ? 'longer' : 'shorter';
  return { text: `${abs} in ${dir} than your fit (${mine}″)`, tone: abs <= CLOSE_IN ? 'close' : 'off' };
}
