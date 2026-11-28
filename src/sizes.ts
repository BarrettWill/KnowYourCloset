// Size guide: flat-lay garment measurements, in inches, for the categories that have them.
import type { Category, Measurement } from './storage';

export type SizeField = { key: Measurement; label: string; hint: string };

export const SIZE_GUIDE: Partial<Record<Category, SizeField[]>> = {
  top: [
    { key: 'length', label: 'length', hint: 'top of the shoulder to the hem' },
    { key: 'pitToPit', label: 'pit to pit', hint: 'straight across, armpit to armpit' },
    { key: 'sleeve', label: 'sleeve', hint: 'shoulder seam to the cuff' },
  ],
  bottom: [
    { key: 'outseam', label: 'outseam', hint: 'top of the waistband to the hem, along the side' },
    { key: 'inseam', label: 'inseam', hint: 'crotch seam to the hem' },
    { key: 'waist', label: 'waist', hint: 'straight across the waistband, laid flat' },
    { key: 'legOpening', label: 'leg opening', hint: 'straight across the hem, laid flat' },
  ],
};

/** Turns what was typed into a measurement: a positive number, or undefined to clear it. */
export function parseMeasurement(text: string): number | undefined {
  const n = parseFloat(text.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : undefined;
}
