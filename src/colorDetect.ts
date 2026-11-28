// Turns a garment's measured average color (RGB) into one of the tag colors in src/tags.ts.
// Matching happens in CIE Lab space, which tracks how different colors *look* far better than raw RGB,
// against a few reference shades per name (e.g. light, mid and dark denim).

type RGB = [number, number, number];

const REFERENCES: Record<string, RGB[]> = {
  black: [
    [18, 18, 20],
    [38, 38, 42],
  ],
  white: [
    [246, 246, 242],
    [226, 226, 220],
  ],
  grey: [
    [90, 90, 94],
    [128, 128, 130],
    [172, 172, 172],
  ],
  beige: [
    [236, 222, 196],
    [216, 195, 160],
    [196, 176, 146],
  ],
  brown: [
    [150, 100, 62],
    [122, 78, 45],
    [86, 58, 40],
  ],
  denim: [
    [104, 132, 170],
    [77, 110, 156],
    [58, 86, 126],
  ],
  navy: [
    [42, 52, 102],
    [31, 42, 85],
    [24, 30, 58],
  ],
  'light blue': [
    [182, 216, 242],
    [156, 203, 239],
  ],
  green: [
    [92, 172, 92],
    [63, 143, 78],
    [38, 108, 58],
  ],
  olive: [
    [132, 132, 82],
    [110, 113, 64],
    [88, 94, 50],
  ],
  yellow: [
    [244, 208, 63],
    [240, 222, 110],
  ],
  orange: [
    [242, 152, 62],
    [230, 126, 34],
  ],
  red: [
    [222, 44, 44],
    [192, 57, 43],
    [160, 32, 32],
  ],
  burgundy: [
    [109, 31, 47],
    [88, 22, 36],
  ],
  pink: [
    [250, 202, 216],
    [242, 162, 192],
    [228, 118, 158],
  ],
  purple: [
    [172, 132, 212],
    [142, 91, 191],
    [108, 60, 148],
  ],
};

function toLab([r, g, b]: RGB): RGB {
  const lin = (c: number) => {
    const v = c / 255;
    return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92;
  };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

const REF_LAB = Object.entries(REFERENCES).flatMap(([name, shades]) => shades.map((s) => ({ name, lab: toLab(s) })));

/** Closest tag color name for a measured RGB color. */
export function colorNameFor(rgb: RGB): string {
  const lab = toLab(rgb);
  let best = REF_LAB[0];
  let bestD = Infinity;
  for (const ref of REF_LAB) {
    const d = (lab[0] - ref.lab[0]) ** 2 + (lab[1] - ref.lab[1]) ** 2 + (lab[2] - ref.lab[2]) ** 2;
    if (d < bestD) {
      bestD = d;
      best = ref;
    }
  }
  return best.name;
}
