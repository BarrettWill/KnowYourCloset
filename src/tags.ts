// Tag options for pieces, plus the season/color knowledge behind suggestions.
import type { Piece, Season } from './storage';

export const SEASONS: Season[] = ['spring', 'summer', 'fall', 'winter'];

/** Main-color choices, with the swatch shown in the tag picker. */
export const PIECE_COLORS: { name: string; swatch: string }[] = [
  { name: 'black', swatch: '#111111' },
  { name: 'white', swatch: '#F7F5EF' },
  { name: 'grey', swatch: '#8E8E93' },
  { name: 'beige', swatch: '#D8C3A0' },
  { name: 'brown', swatch: '#7A4E2D' },
  { name: 'denim', swatch: '#4D6E9C' },
  { name: 'navy', swatch: '#1F2A55' },
  { name: 'light blue', swatch: '#9CCBEF' },
  { name: 'green', swatch: '#3F8F4E' },
  { name: 'olive', swatch: '#6E7140' },
  { name: 'yellow', swatch: '#F4D03F' },
  { name: 'orange', swatch: '#E67E22' },
  { name: 'red', swatch: '#C0392B' },
  { name: 'burgundy', swatch: '#6D1F2F' },
  { name: 'pink', swatch: '#F2A2C0' },
  { name: 'purple', swatch: '#8E5BBF' },
];

/** Neutrals go with every season. */
export const NEUTRALS = ['black', 'white', 'grey', 'beige', 'denim', 'navy'];

/** Colors that feel right in each season (on top of the neutrals). */
const SEASON_COLORS: Record<Season, string[]> = {
  spring: ['light blue', 'pink', 'green', 'yellow', 'purple'],
  summer: ['white', 'light blue', 'yellow', 'orange', 'pink', 'red'],
  fall: ['brown', 'olive', 'orange', 'burgundy', 'yellow', 'green'],
  winter: ['burgundy', 'green', 'red', 'brown', 'purple'],
};

export const swatchFor = (color?: string) => PIECE_COLORS.find((c) => c.name === color)?.swatch;

/** The season to dress for, from today's temperature when we have it, otherwise from the date. */
export function seasonFor(date: Date, highC?: number | null): Season {
  if (highC != null) {
    if (highC >= 24) return 'summer';
    if (highC <= 8) return 'winter';
  }
  const m = date.getMonth(); // northern hemisphere
  if (m <= 1 || m === 11) return 'winter';
  if (m <= 4) return 'spring';
  if (m <= 7) return 'summer';
  return 'fall';
}

/** Tag-based fit for today. Untagged pieces count as fitting. */
export function seasonFits(piece: Piece, season: Season): boolean {
  const s = piece.tags?.seasons;
  return !s?.length || s.includes(season);
}

export function colorSuits(piece: Piece, season: Season): boolean {
  const c = piece.tags?.color;
  return !c || NEUTRALS.includes(c) || SEASON_COLORS[season].includes(c);
}
