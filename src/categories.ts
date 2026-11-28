// The kinds of clothing the closet knows about. Every page (builder, racks, calendar, lookbook,
// suggestions) reads this one list, so adding a category here is enough to show it everywhere.
import { colors } from './retro';
import type { Category, Outfit, Piece } from './storage';

export type OutfitField = 'topId' | 'bottomId' | 'outerwearId' | 'shoesId' | 'accessoryId';

export type CategoryInfo = {
  key: Category;
  /** "tops", used in headings */
  title: string;
  /** "top", used in sentences */
  singular: string;
  ringColor: string;
  /** Where this category's piece is stored in an Outfit. */
  field: OutfitField;
  /** Tops and bottoms make an outfit; the rest are optional extras. */
  required: boolean;
};

export const CATEGORIES: CategoryInfo[] = [
  { key: 'top', title: 'tops', singular: 'top', ringColor: colors.fiPink, field: 'topId', required: true },
  {
    key: 'bottom',
    title: 'bottoms',
    singular: 'bottom',
    ringColor: colors.fiOrange,
    field: 'bottomId',
    required: true,
  },
  {
    key: 'outerwear',
    title: 'outerwear',
    singular: 'outerwear piece',
    ringColor: colors.fiTeal,
    field: 'outerwearId',
    required: false,
  },
  {
    key: 'shoes',
    title: 'shoes',
    singular: 'pair of shoes',
    ringColor: colors.fiPurple,
    field: 'shoesId',
    required: false,
  },
  {
    key: 'accessory',
    title: 'accessories',
    singular: 'accessory',
    ringColor: colors.fiGreen,
    field: 'accessoryId',
    required: false,
  },
];

export const EXTRA_CATEGORIES = CATEGORIES.filter((c) => !c.required);

export const categoryInfo = (key: Category) => CATEGORIES.find((c) => c.key === key)!;

/** Every piece id in an outfit, in category order (skipping empty extras). */
export function outfitIds(o: Outfit): string[] {
  return CATEGORIES.map((c) => o[c.field]).filter((id): id is string => !!id);
}

/** True when two outfits are exactly the same pieces. */
export function sameOutfit(a: Outfit, b: Outfit): boolean {
  return CATEGORIES.every((c) => (a[c.field] ?? '') === (b[c.field] ?? ''));
}

/** True for pieces you still own (not donated/sold) that aren't the dev-only example outfit. */
export function inCloset(p: Piece): boolean {
  // The dev example outfit (src/example.ts) only exists to demo the calendar, so keep it out of
  // the closet. It stays in storage so November 20 still shows it.
  return !p.archived && !p.id.startsWith('example-');
}

/** Pieces still in the closet, grouped by category, oldest first. */
export function groupByCategory(pieces: Piece[]): Record<Category, Piece[]> {
  const groups = Object.fromEntries(CATEGORIES.map((c) => [c.key, [] as Piece[]])) as Record<Category, Piece[]>;
  for (const p of [...pieces].sort((a, b) => a.addedAt - b.addedAt)) {
    if (!inCloset(p)) continue;
    groups[p.category]?.push(p);
  }
  return groups;
}

/** Outfit to/from the builder's URL params (?top=…&bottom=…&shoes=…). */
export function outfitToParams(o: Outfit): Record<string, string> {
  const params: Record<string, string> = {};
  for (const c of CATEGORIES) if (o[c.field]) params[c.key] = o[c.field]!;
  return params;
}
