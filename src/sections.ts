import type { ArtName } from './ClipArt';
import { colors } from './retro';

export type Section = {
  /** URL segment; "builder" is the home page at "/". */
  slug: string;
  href: string;
  label: string;
  color: string;
  art: ArtName;
};

// The sidebar menu. Every entry is a real page.
export const SECTIONS: Section[] = [
  { slug: 'builder', href: '/', label: 'outfit builder', color: colors.fiGreen, art: 'dressForm' },
  { slug: 'closet', href: '/closet', label: 'closet', color: colors.fiTeal, art: 'hanger' },
  { slug: 'cleanout', href: '/cleanout', label: 'closet cleanout', color: colors.fiPink, art: 'broom' },
  { slug: 'calendar', href: '/calendar', label: 'calendar', color: colors.fiOrange, art: 'calendar' },
  { slug: 'lookbook', href: '/lookbook', label: 'saved looks', color: colors.fiPurple, art: 'garmentBag' },
  { slug: 'suggest', href: '/suggest', label: 'suggest an outfit', color: colors.fiBlue, art: 'crystalBall' },
];
