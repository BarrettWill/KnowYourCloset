/**
 * Browser JavaScript that cuts a clothing piece out of its photo. It runs in two places, so it's kept
 * as one plain-JS string:
 *   - on the web, inside the page itself (removeBackground.web.ts)
 *   - on iPhone, inside a hidden web view (BackgroundRemoverHost.tsx), since Expo Go can't run the model natively
 *
 * Steps: shrink the photo to at most MAX_SIDE px, run IMG.LY's on-device background-removal model
 * (an open-source ISNet segmentation model running on WebAssembly; nothing is uploaded), then trim the
 * empty transparent space so the garment fills its frame. The model (~40–80MB) downloads once on first
 * use and is cached by the browser after that.
 *
 * Library licence: @imgly/background-removal is AGPL-3.0. That's fine for personal use; publishing the app
 * would mean either open-sourcing it under the AGPL or getting a commercial licence from IMG.LY.
 *
 * Defines two globals:
 *   kycCutout(input: Blob | string, model: string) => Promise<{ png: Blob, rgb: [r,g,b] | null }>
 *     (a transparent PNG, plus the garment's main color)
 *   kycColorOf(input: Blob | string) => Promise<[r,g,b] | null>  (main color of an already-saved piece)
 */
export const CUTOUT_SCRIPT = String.raw`
var KYC_LIB_URL = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm';
var KYC_MAX_SIDE = 1024;
var kycLib = null;

function kycLoadImage(blob) {
  return new Promise(function (resolve, reject) {
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('could not read image')); };
    img.src = url;
  });
}

// Main color of the visible (non-transparent) pixels: group them into coarse color buckets, take the
// biggest bucket and average it. Using the biggest bucket (not the overall average) keeps a logo, print
// or shadow from dragging the result toward a muddy in-between color.
function kycDominant(px) {
  var counts = new Uint32Array(512), sums = new Float64Array(512 * 3), total = 0;
  for (var i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 200) continue;
    var r = px[i], g = px[i + 1], b = px[i + 2];
    var k = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    counts[k]++; sums[k * 3] += r; sums[k * 3 + 1] += g; sums[k * 3 + 2] += b; total++;
  }
  if (total < 50) return null;
  var best = 0;
  for (var j = 1; j < 512; j++) if (counts[j] > counts[best]) best = j;
  var n = counts[best];
  return [Math.round(sums[best * 3] / n), Math.round(sums[best * 3 + 1] / n), Math.round(sums[best * 3 + 2] / n)];
}

async function kycColorOf(input) {
  var blob = typeof input === 'string' ? await (await fetch(input)).blob() : input;
  var img = await kycLoadImage(blob);
  var scale = Math.min(1, 256 / Math.max(img.naturalWidth, img.naturalHeight));
  var c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * scale));
  c.height = Math.max(1, Math.round(img.naturalHeight * scale));
  var g = c.getContext('2d');
  g.drawImage(img, 0, 0, c.width, c.height);
  return kycDominant(g.getImageData(0, 0, c.width, c.height).data);
}

function kycCanvasBlob(canvas) {
  return new Promise(function (resolve, reject) {
    canvas.toBlob(function (b) { b ? resolve(b) : reject(new Error('could not encode image')); }, 'image/png');
  });
}

async function kycCutout(input, model) {
  var blob = typeof input === 'string' ? await (await fetch(input)).blob() : input;
  if (!kycLib) kycLib = import(KYC_LIB_URL);
  var lib = await kycLib;

  // 1) shrink: big phone photos are slow and memory-hungry, and the closet shows them small anyway
  var img = await kycLoadImage(blob);
  var scale = Math.min(1, KYC_MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  var c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * scale);
  c.height = Math.round(img.naturalHeight * scale);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  var small = await kycCanvasBlob(c);

  // 2) remove the background (transparent PNG out)
  var cut = await lib.removeBackground(small, { model: model, output: { format: 'image/png' } });

  // 3) clean up and trim to the garment plus a little breathing room
  var cutImg = await kycLoadImage(cut);
  var w = cutImg.naturalWidth, h = cutImg.naturalHeight;
  var t = document.createElement('canvas');
  t.width = w; t.height = h;
  var g = t.getContext('2d');
  g.drawImage(cutImg, 0, 0);
  var image = g.getImageData(0, 0, w, h);
  var px = image.data;
  // Faint leftover haze from the background -> fully clear. Count solid pixels per row and column.
  var rows = new Uint32Array(h), cols = new Uint32Array(w);
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      var a = (y * w + x) * 4 + 3;
      if (px[a] < 40) px[a] = 0;
      else if (px[a] > 128) { rows[y]++; cols[x]++; }
    }
  }
  g.putImageData(image, 0, 0);
  var rgb = kycDominant(px);
  // Trim rows/columns that only hold a few stray specks.
  var minRow = Math.max(2, Math.round(w * 0.004)), minCol = Math.max(2, Math.round(h * 0.004));
  var minX = 0, maxX = w - 1, minY = 0, maxY = h - 1;
  while (minY < h && rows[minY] < minRow) minY++;
  while (maxY > minY && rows[maxY] < minRow) maxY--;
  while (minX < w && cols[minX] < minCol) minX++;
  while (maxX > minX && cols[maxX] < minCol) maxX--;
  if (minY >= h || minX >= w || maxX - minX < 8 || maxY - minY < 8) throw new Error('no clothing found in the photo');
  var pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.04);
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad); maxY = Math.min(h - 1, maxY + pad);
  var out = document.createElement('canvas');
  out.width = maxX - minX + 1; out.height = maxY - minY + 1;
  out.getContext('2d').drawImage(t, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
  return { png: await kycCanvasBlob(out), rgb: rgb };
}
`;
