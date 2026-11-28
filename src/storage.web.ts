// Browser version of storage.ts (Metro picks this file automatically on web).
// Images live in IndexedDB as Blobs; the piece list lives in localStorage.
import type { Category, Look, OutfitLog, Piece, Settings } from './storage';

export type { Archived, Category, Look, Measurement, Outfit, OutfitLog, Piece, PieceTags, Season, Settings } from './storage';

const INDEX_KEY = 'know-your-closet:pieces';
const LOG_KEY = 'know-your-closet:outfits';
const LOOKS_KEY = 'know-your-closet:looks';
const SETTINGS_KEY = 'know-your-closet:settings';
const DB_NAME = 'know-your-closet';
const STORE = 'images';

const objectUrls = new Map<string, string>();
let dbPromise: Promise<IDBDatabase> | undefined;

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function uriFor(piece: Piece): string {
  return objectUrls.get(piece.id) ?? '';
}

export async function loadPieces(): Promise<Piece[]> {
  let pieces: Piece[] = [];
  try {
    const data = JSON.parse(localStorage.getItem(INDEX_KEY) ?? '[]');
    if (Array.isArray(data)) pieces = data;
  } catch {
    return [];
  }
  const loaded: Piece[] = [];
  for (const piece of pieces) {
    const blob = await run<Blob | undefined>('readonly', (s) => s.get(piece.id));
    if (!blob) continue; // image missing (e.g. site data cleared); drop it
    objectUrls.set(piece.id, URL.createObjectURL(blob));
    loaded.push(piece);
  }
  return loaded;
}

export async function savePieces(pieces: Piece[]): Promise<void> {
  localStorage.setItem(INDEX_KEY, JSON.stringify(pieces));
}

export async function importImage(category: Category, sourceUri: string, fixedId?: string): Promise<Piece> {
  const id = fixedId ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const blob = await (await fetch(sourceUri)).blob();
  await run('readwrite', (s) => s.put(blob, id));
  objectUrls.set(id, URL.createObjectURL(blob));
  return { id, category, filename: id, addedAt: Date.now() };
}

export function deleteImage(piece: Piece): void {
  run('readwrite', (s) => s.delete(piece.id)).catch(() => {});
  const url = objectUrls.get(piece.id);
  if (url) URL.revokeObjectURL(url);
  objectUrls.delete(piece.id);
}

export async function loadOutfitLog(): Promise<OutfitLog> {
  try {
    const data = JSON.parse(localStorage.getItem(LOG_KEY) ?? '{}');
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

export async function saveOutfitLog(log: OutfitLog): Promise<void> {
  localStorage.setItem(LOG_KEY, JSON.stringify(log));
}

export async function loadLooks(): Promise<Look[]> {
  try {
    const data = JSON.parse(localStorage.getItem(LOOKS_KEY) ?? '[]');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function saveLooks(looks: Look[]): Promise<void> {
  localStorage.setItem(LOOKS_KEY, JSON.stringify(looks));
}

export async function loadSettings(): Promise<Settings> {
  try {
    const data = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
