import * as ImagePicker from 'expo-image-picker';

import { removeBackground } from './bgremove/removeBackground';
import { colorNameFor } from './colorDetect';
import { notify } from './dialogs';
import { Category, Piece, importImage } from './storage';

/**
 * Opens the camera or photo library, cuts each chosen photo out of its background, and copies the result
 * into the closet. Returns the new pieces (empty if the user cancelled). The caller saves them into its
 * piece list. `onProgress` reports what's happening so the screen can show it (null when finished).
 * If a cutout fails, the original photo is kept so nothing is lost.
 * Throws if a photo couldn't be imported.
 */
export async function pickAndImport(
  category: Category,
  source: 'camera' | 'library',
  onProgress?: (status: string | null) => void,
): Promise<Piece[]> {
  let result: ImagePicker.ImagePickerResult;
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      notify('Camera access needed', 'Turn on camera access for this app in Settings to take photos.');
      return [];
    }
    result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'] });
  } else {
    result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 0,
    });
  }
  if (result.canceled || !result.assets?.length) return [];

  const added: Piece[] = [];
  let failed = 0;
  try {
    for (const [i, asset] of result.assets.entries()) {
      const total = result.assets.length;
      onProgress?.(total > 1 ? `cutting out ${i + 1}/${total}...` : 'cutting out...');
      let cutout: Awaited<ReturnType<typeof removeBackground>> | null = null;
      try {
        cutout = await removeBackground(asset.uri);
      } catch (e) {
        console.warn('background removal failed', e);
        failed++;
      }
      try {
        const piece = await importImage(category, cutout?.uri ?? asset.uri);
        // pre-fill the color tag from the cut-out pixels; it can be changed by hand on the closet page
        if (cutout?.rgb) piece.tags = { color: colorNameFor(cutout.rgb), colorAuto: true };
        added.push(piece);
      } finally {
        cutout?.dispose();
      }
    }
  } finally {
    onProgress?.(null);
  }

  if (failed) {
    notify(
      'Couldn’t remove the background',
      `${failed === 1 ? 'That photo was' : `${failed} photos were`} added as-is. Background removal needs internet the first time, to download its model.`,
    );
  }
  return added;
}
