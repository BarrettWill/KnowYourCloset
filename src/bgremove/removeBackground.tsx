import { ComponentType, Ref, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView as RawWebView, WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { File, Paths } from 'expo-file-system';

import { CUTOUT_SCRIPT } from './cutoutScript';

/** `rgb` is the garment's main color, measured from the cut-out pixels (null if it couldn't tell). */
export type Cutout = { uri: string; rgb: [number, number, number] | null; dispose: () => void };
type RGB = [number, number, number];

/**
 * iPhone background removal. Expo Go can't run the segmentation model natively, so a hidden web view
 * (BackgroundRemoverHost, mounted once in the root layout) runs the same browser script the web version
 * uses. Photos go in and transparent PNGs come back over the web view's message bridge; nothing leaves the phone.
 */

const SEND_MAX_SIDE = 1024; // shrink before crossing the bridge; the cutout script would shrink to this anyway
const TIMEOUT_MS = 180_000; // the first run also downloads the ~40MB model

// react-native-webview's class typings don't line up with this React Native version's types, so describe
// just the parts used here.
type WebViewHandle = { injectJavaScript: (script: string) => void; reload: () => void };
const WebView = RawWebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewHandle> }>;

type Result = { data?: string; rgb?: RGB | null };
type Pending = { resolve: (r: Result) => void; reject: (e: Error) => void };

let webView: WebViewHandle | null = null;
let readyResolve: (() => void) | null = null;
let ready = new Promise<void>((r) => (readyResolve = r));
const pending = new Map<number, Pending>();
let nextId = 1;

const HTML = `<!doctype html><html><head><meta charset="utf-8"></head><body><script>
${CUTOUT_SCRIPT}
function kycPost(msg) { window.ReactNativeWebView.postMessage(JSON.stringify(msg)); }
window.kycRun = async function (id, dataUrl) {
  try {
    var res = await kycCutout(dataUrl, 'isnet_quint8'); // small model: easier on iPhone memory
    var reader = new FileReader();
    reader.onload = function () { kycPost({ id: id, ok: true, data: reader.result, rgb: res.rgb }); };
    reader.onerror = function () { kycPost({ id: id, ok: false, error: 'could not read result' }); };
    reader.readAsDataURL(res.png);
  } catch (e) {
    kycPost({ id: id, ok: false, error: String((e && e.message) || e) });
  }
};
window.kycColor = async function (id, dataUrl) {
  try {
    kycPost({ id: id, ok: true, rgb: await kycColorOf(dataUrl) });
  } catch (e) {
    kycPost({ id: id, ok: false, error: String((e && e.message) || e) });
  }
};
kycPost({ ready: true });
</script></body></html>`;

function failAll(reason: string) {
  for (const p of pending.values()) p.reject(new Error(reason));
  pending.clear();
}

/**
 * Downscaled copy of the photo as a data URL, ready to send to the web view. JPEG for camera photos;
 * PNG for saved pieces, so their transparent background survives for color measuring.
 */
async function photoAsDataUrl(uri: string, maxSide = SEND_MAX_SIDE, png = false): Promise<string> {
  const first = await ImageManipulator.manipulate(uri).renderAsync();
  let image = first;
  if (Math.max(first.width, first.height) > maxSide) {
    const size = first.width >= first.height ? { width: maxSide } : { height: maxSide };
    image = await ImageManipulator.manipulate(uri).resize(size).renderAsync();
  }
  const saved = await image.saveAsync(
    png ? { format: SaveFormat.PNG, base64: true } : { format: SaveFormat.JPEG, compress: 0.92, base64: true },
  );
  if (!saved.base64) throw new Error('could not read photo');
  return `data:image/${png ? 'png' : 'jpeg'};base64,${saved.base64}`;
}

/** Sends one job to the web view and waits for its reply. */
async function runInWebView(fn: 'kycRun' | 'kycColor', dataUrl: string, timeoutMs: number): Promise<Result> {
  await ready;
  const id = nextId++;
  return new Promise<Result>((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('background removal timed out'));
    }, timeoutMs);
    pending.set(id, {
      resolve: (r) => (clearTimeout(timer), resolve(r)),
      reject: (e) => (clearTimeout(timer), reject(e)),
    });
    if (!webView) return pending.get(id)!.reject(new Error('background remover not running'));
    webView.injectJavaScript(`window.${fn}(${id}, ${JSON.stringify(dataUrl)}); true;`);
  });
}

/** Removes the background from a photo. Returns a temporary transparent PNG; call dispose() once it's saved. */
export async function removeBackground(uri: string): Promise<Cutout> {
  const dataUrl = await photoAsDataUrl(uri);
  const result = await runInWebView('kycRun', dataUrl, TIMEOUT_MS);
  const resultDataUrl = result.data;
  if (!resultDataUrl) throw new Error('background removal failed');

  const file = new File(Paths.cache, `cutout-${Date.now()}-${nextId}.png`);
  file.create();
  await file.write(resultDataUrl.slice(resultDataUrl.indexOf(',') + 1), { encoding: 'base64' });
  return {
    uri: file.uri,
    rgb: result.rgb ?? null,
    dispose: () => {
      if (file.exists) file.delete();
    },
  };
}

/** Main color of an image already in the closet (null if it couldn't tell). */
export async function measureColor(uri: string): Promise<RGB | null> {
  try {
    return (await runInWebView('kycColor', await photoAsDataUrl(uri, 256, true), 20_000)).rgb ?? null;
  } catch {
    return null;
  }
}

function onMessage(e: WebViewMessageEvent) {
  let msg: { ready?: boolean; id?: number; ok?: boolean; data?: string; rgb?: RGB | null; error?: string };
  try {
    msg = JSON.parse(e.nativeEvent.data);
  } catch {
    return;
  }
  if (msg.ready) return readyResolve?.();
  const p = msg.id != null ? pending.get(msg.id) : undefined;
  if (!p) return;
  pending.delete(msg.id!);
  if (msg.ok) p.resolve({ data: msg.data, rgb: msg.rgb });
  else p.reject(new Error(msg.error || 'background removal failed'));
}

/** Invisible 1×1 web view that does the cutting. Mount once, near the root of the app. */
export function BackgroundRemoverHost() {
  const ref = useRef<WebViewHandle>(null);

  useEffect(() => {
    webView = ref.current;
    return () => {
      webView = null;
    };
  }, []);

  // If iOS reclaims the web view's memory, fail what was in flight and start a fresh page.
  const restart = () => {
    failAll('background remover restarted');
    ready = new Promise<void>((r) => (readyResolve = r));
    ref.current?.reload();
  };

  return (
    <View pointerEvents="none" style={styles.host}>
      <WebView
        ref={ref}
        source={{ html: HTML, baseUrl: 'https://localhost/' }}
        originWhitelist={['*']}
        javaScriptEnabled
        onMessage={onMessage}
        onContentProcessDidTerminate={restart}
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' },
  webview: { width: 1, height: 1, backgroundColor: 'transparent' },
});
