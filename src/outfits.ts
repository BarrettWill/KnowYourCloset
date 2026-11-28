// Shared outfit helpers for the outfit builder, lookbook, calendar and suggestion pages.
import { outfitIds, sameOutfit } from './categories';
import { dateKey } from './dates';
import { Look, Outfit, OutfitLog, loadLooks, loadOutfitLog, saveLooks, saveOutfitLog } from './storage';

/** Days up to and including today. Later days in the log are outfits planned ahead, not worn yet. */
const isPast = (day: string) => day <= dateKey(new Date());

/** How many days each piece has been worn, and the most recent day it was worn ("YYYY-MM-DD"). */
export function wearStats(log: OutfitLog) {
  const count = new Map<string, number>();
  const last = new Map<string, string>();
  for (const [day, outfit] of Object.entries(log)) {
    if (!isPast(day)) continue;
    for (const id of outfitIds(outfit)) {
      count.set(id, (count.get(id) ?? 0) + 1);
      if (!last.has(id) || last.get(id)! < day) last.set(id, day);
    }
  }
  return { count, last };
}

/** Days this exact outfit was worn. */
export function timesWornTogether(log: OutfitLog, outfit: Outfit): number {
  return Object.entries(log).filter(([day, e]) => isPast(day) && sameOutfit(e, outfit)).length;
}

/** Only the outfit fields (drops a Look's id/savedAt, and empty extras). */
export function pickOutfit(o: Outfit): Outfit {
  const out: Outfit = { topId: o.topId, bottomId: o.bottomId };
  if (o.outerwearId) out.outerwearId = o.outerwearId;
  if (o.shoesId) out.shoesId = o.shoesId;
  if (o.accessoryId) out.accessoryId = o.accessoryId;
  return out;
}

/** Puts an outfit on a calendar day (replacing anything already there). Future days count as planned. */
export async function logOutfitOn(day: string, outfit: Outfit): Promise<void> {
  const log = await loadOutfitLog();
  log[day] = pickOutfit(outfit);
  await saveOutfitLog(log);
}

/** Logs an outfit as today's on the calendar (replacing anything already logged today). */
export const logOutfitToday = (outfit: Outfit) => logOutfitOn(dateKey(new Date()), outfit);

/** Adds an outfit to the lookbook. Returns false if that exact outfit was already saved. */
export async function saveToLookbook(outfit: Outfit): Promise<boolean> {
  const looks = await loadLooks();
  if (looks.some((l) => sameOutfit(l, outfit))) return false;
  const look: Look = {
    ...pickOutfit(outfit),
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    savedAt: Date.now(),
  };
  await saveLooks([look, ...looks]); // newest first
  return true;
}
