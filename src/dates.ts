// Local-time date helpers. Keys are "YYYY-MM-DD" in the phone's own time zone, so "today" is the user's today.

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

const pad = (n: number) => String(n).padStart(2, '0');

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function keyToDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function monthName(month: number): string {
  return MONTHS[month];
}

/** "sat.nov.21", in the app's dot-name style. */
export function dotDate(key: string): string {
  const d = keyToDate(key);
  return `${WEEKDAYS[d.getDay()]}.${MONTHS[d.getMonth()].slice(0, 3)}.${d.getDate()}`;
}

/** "nov 21" */
export function shortDate(key: string): string {
  const d = keyToDate(key);
  return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
}

/** "may 2, 2026" */
export function longDate(key: string): string {
  const d = keyToDate(key);
  return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}`;
}

/** The date `months` calendar months from `from` (negative = in the past). */
export function addMonths(from: Date, months: number): Date {
  const d = new Date(from.getFullYear(), from.getMonth() + months, from.getDate());
  // e.g. Aug 31 - 6 months has no Feb 31; clamp to the last day of that month
  if (d.getDate() !== from.getDate()) d.setDate(0);
  return d;
}

/** Calendar grid for a month: leading nulls for the days before the 1st, padded to whole weeks. */
export function monthGrid(year: number, month: number): (string | null)[] {
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = Array(first).fill(null);
  for (let d = 1; d <= days; d++) cells.push(dateKey(new Date(year, month, d)));
  while (cells.length % 7) cells.push(null);
  return cells;
}
