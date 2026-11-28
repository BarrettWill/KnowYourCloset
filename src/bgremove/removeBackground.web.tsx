import { CUTOUT_SCRIPT } from './cutoutScript';

/** `rgb` is the garment's main color, measured from the cut-out pixels (null if it couldn't tell). */
export type Cutout = { uri: string; rgb: [number, number, number] | null; dispose: () => void };
type RGB = [number, number, number];

type Script = {
  kycCutout: (input: Blob | string, model: string) => Promise<{ png: Blob; rgb: RGB | null }>;
  kycColorOf: (input: Blob | string) => Promise<RGB | null>;
};
let script: Script | null = null;
// Evaluated at runtime (not bundled) so the model library loads straight from its CDN on first use.
const loadScript = () => (script ??= new Function(`${CUTOUT_SCRIPT}\nreturn { kycCutout, kycColorOf };`)() as Script);

/**
 * Removes the background from a photo, right here in the browser. Returns a temporary URL for the
 * transparent PNG; call dispose() once it has been saved.
 */
export async function removeBackground(uri: string): Promise<Cutout> {
  const blob = await (await fetch(uri)).blob();
  // medium model: computers have the memory for it
  const { png, rgb } = await loadScript().kycCutout(blob, 'isnet_fp16');
  const url = URL.createObjectURL(png);
  return { uri: url, rgb, dispose: () => URL.revokeObjectURL(url) };
}

/** Main color of an image already in the closet (null if it couldn't tell). */
export async function measureColor(uri: string): Promise<RGB | null> {
  try {
    return await loadScript().kycColorOf(uri);
  } catch {
    return null;
  }
}

/** Web doesn't need a hidden web view; the page itself runs the model. */
export function BackgroundRemoverHost() {
  return null;
}
