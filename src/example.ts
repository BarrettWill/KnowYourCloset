// DEV ONLY: adds an example outfit so the calendar has something to show.
// The first time the calendar opens in development, this puts an example striped top and jeans
// in the closet and logs them as the outfit worn on November 20, 2026.
// It never runs in a real app build, and won't re-add anything once the example top exists.
// Delete this file (and its call in CalendarScreen.tsx) when you no longer want it.
import { Asset } from 'expo-asset';

import { importImage, loadOutfitLog, loadPieces, saveOutfitLog, savePieces } from './storage';

const EXAMPLE_DATE = '2026-11-20';
const TOP_ID = 'example-top';
const BOTTOM_ID = 'example-bottom';

/** Returns true if it added the example (so the caller should reload its data). */
export async function addExampleOutfitOnce(): Promise<boolean> {
  if (!__DEV__) return false;
  const pieces = await loadPieces();
  if (pieces.some((p) => p.id === TOP_ID)) return false;

  const [topAsset, bottomAsset] = await Asset.loadAsync([
    require('../assets/examples/example-top.png'),
    require('../assets/examples/example-bottom.png'),
  ]);
  const top = await importImage('top', topAsset.localUri ?? topAsset.uri, TOP_ID);
  const bottom = await importImage('bottom', bottomAsset.localUri ?? bottomAsset.uri, BOTTOM_ID);
  await savePieces([...pieces.filter((p) => p.id !== BOTTOM_ID), top, bottom]);

  const log = await loadOutfitLog();
  log[EXAMPLE_DATE] = { topId: TOP_ID, bottomId: BOTTOM_ID };
  await saveOutfitLog(log);
  return true;
}
