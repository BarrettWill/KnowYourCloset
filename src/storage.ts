import { Directory, File, Paths } from 'expo-file-system';

export type Category = 'top' | 'bottom' | 'outerwear' | 'shoes' | 'accessory';

export type Season = 'spring' | 'summer' | 'fall' | 'winter';

/** Optional labels a piece can carry. Anything left out counts as "fits everything". */
export type PieceTags = {
  /** Seasons it's worn in; empty or missing = all year. */
  seasons?: Season[];
  /** Main color, one of the names in src/tags.ts. */
  color?: string;
  /** True when `color` was detected from the photo rather than picked by hand. */
  colorAuto?: boolean;
  favorite?: boolean;
  /** Size guide measurements in inches (see src/sizes.ts for which apply to each category). */
  measurements?: Partial<Record<Measurement, number>>;
  /** This piece fits you well, so its measurements count toward your fit in fit check. */
  fitsWell?: boolean;
  /** What you paid, in dollars, for cost per wear. */
  price?: number;
};

export type Measurement = 'length' | 'pitToPit' | 'sleeve' | 'outseam' | 'inseam' | 'waist' | 'legOpening';

/** A piece that's left the closet. It's kept so the calendar and saved looks still show it. */
export type Archived = { as: 'donated' | 'sold'; at: number };

export type Piece = {
  id: string;
  category: Category;
  /** File name inside the closet folder. Stored relative because iOS can move the app's container between updates. */
  filename: string;
  addedAt: number;
  tags?: PieceTags;
  /** Set once the piece has been donated or sold; it then stays out of the closet, builder and suggestions. */
  archived?: Archived;
};

/** One outfit: always a top and a bottom, plus any of the optional extras. */
export type Outfit = { topId: string; bottomId: string; outerwearId?: string; shoesId?: string; accessoryId?: string };

/** What was worn on each day, keyed by local date "YYYY-MM-DD". */
export type OutfitLog = Record<string, Outfit>;

/** An outfit saved to the lookbook. */
export type Look = Outfit & { id: string; savedAt: number };

/** App preferences (currently just the city used for weather-aware suggestions). */
export type Settings = { city?: { name: string; lat: number; lon: number } };

const closetDir = new Directory(Paths.document, 'closet');
const indexFile = new File(Paths.document, 'closet.json');
const logFile = new File(Paths.document, 'outfits.json');
const looksFile = new File(Paths.document, 'looks.json');
const settingsFile = new File(Paths.document, 'settings.json');

export function uriFor(piece: Piece): string {
  return new File(closetDir, piece.filename).uri;
}

export async function loadPieces(): Promise<Piece[]> {
  if (!indexFile.exists) return [];
  try {
    const data = JSON.parse(await indexFile.text());
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function savePieces(pieces: Piece[]): Promise<void> {
  if (!indexFile.exists) indexFile.create();
  await indexFile.write(JSON.stringify(pieces));
}

/** Copies an image (e.g. from the picker's temporary cache) into permanent app storage. */
export async function importImage(category: Category, sourceUri: string, fixedId?: string): Promise<Piece> {
  if (!closetDir.exists) closetDir.create({ intermediates: true });
  const id = fixedId ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const ext = sourceUri.split('?')[0].split('.').pop()?.toLowerCase() || 'jpg';
  const filename = `${id}.${ext}`;
  await new File(sourceUri).copy(new File(closetDir, filename));
  return { id, category, filename, addedAt: Date.now() };
}

export function deleteImage(piece: Piece): void {
  const file = new File(closetDir, piece.filename);
  if (file.exists) file.delete();
}

export async function loadOutfitLog(): Promise<OutfitLog> {
  if (!logFile.exists) return {};
  try {
    const data = JSON.parse(await logFile.text());
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

export async function saveOutfitLog(log: OutfitLog): Promise<void> {
  if (!logFile.exists) logFile.create();
  await logFile.write(JSON.stringify(log));
}

export async function loadLooks(): Promise<Look[]> {
  if (!looksFile.exists) return [];
  try {
    const data = JSON.parse(await looksFile.text());
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function saveLooks(looks: Look[]): Promise<void> {
  if (!looksFile.exists) looksFile.create();
  await looksFile.write(JSON.stringify(looks));
}

export async function loadSettings(): Promise<Settings> {
  if (!settingsFile.exists) return {};
  try {
    const data = JSON.parse(await settingsFile.text());
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  if (!settingsFile.exists) settingsFile.create();
  await settingsFile.write(JSON.stringify(settings));
}
