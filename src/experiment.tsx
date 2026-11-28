// ─────────────────────────────────────────────────────────────────────────────
// EXPERIMENTS: pinches of extra references. Each has its own on/off switch.
//
// 1) EXPERIMENT_Y2K
//  - Sebastian (2000): thin light-blue "tech" grid lines + long swooping curves,
//    and one boxed, inverted letter in the logo (like SEBA[S]TIAN).
//  - Zara (2003): a few soft lime/yellow bokeh circles.
//
//    Off: set EXPERIMENT_Y2K to false. Remove for good: delete its section below and the lines
//    marked "EXPERIMENT_Y2K" in src/Backdrop.tsx and src/Shell.tsx.
//
// 2) EXPERIMENT_TECHNO (techno / music / Y2K)
//  - Modjo (2001): the outfit builder's big discs get vinyl-record grooves; the counters become
//    a tiny pixel-font, CD-player style track number ("01/03").
//  - Kasander Film Company (2002): a rainbow "racetrack" stripe through the background, and a row
//    of little coloured arrows at the start of each heading's gold rule.
//    Off: set EXPERIMENT_TECHNO to false. Remove for good: delete its section below and the lines
//    marked "EXPERIMENT_TECHNO" in src/Backdrop.tsx, src/ClothingSlot.tsx and src/retro.ts.
//
// 3) EXPERIMENT_ROUGH (less polished, more hand-made 90s background)
//  - Shapes are hand-drawn: slightly wobbly, faceted outlines instead of perfect vector circles.
//  - Shading is dithered (checkerboard pixels, like 16-colour GIFs) instead of smooth see-through fades.
//  - Hard, unblurred drop shadows; the black swirl gets a misregistered magenta print offset.
//  - CRT scanlines and pixel grain over the whole background.
//    Off: set EXPERIMENT_ROUGH to false. Remove for good: delete its section below and the lines
//    marked "EXPERIMENT_ROUGH" in src/Backdrop.tsx and the Y2K bokeh above.
//
// Turning a switch off puts everything back exactly how it was before that experiment.
// ─────────────────────────────────────────────────────────────────────────────
import { Text, TextStyle, View } from 'react-native';
import Svg, { G, Circle, Line, Path, Pattern, Rect } from 'react-native-svg';

export const EXPERIMENT_Y2K = false;

/**
 * One letter knocked out of a tight white box, like the "S" in SEBASTIAN.
 * The box is a clipped window onto a full-height copy of the letter, so it lines up exactly with the
 * surrounding text (same font, size and lineHeight) while the white only covers the letter itself.
 */
export function Y2KBoxedLetter({
  letter,
  style,
  lineHeight,
}: {
  letter: string;
  style: TextStyle;
  lineHeight: number;
}) {
  const top = lineHeight * 0.34;
  const height = lineHeight * 0.5;
  return (
    <View style={{ height: lineHeight, justifyContent: 'flex-start' }}>
      <View style={{ marginTop: top, height, backgroundColor: '#FFFFFF', overflow: 'hidden', paddingHorizontal: 2 }}>
        <Text style={[style, { color: '#03033D', marginTop: -top }]}>{letter}</Text>
      </View>
    </View>
  );
}

const lime = '#B8E61E';
const limeSoft = '#DDF55A';
const techBlue = '#8FD3FF';

/** Extra background layer, drawn inside the Backdrop's SVG above the arcs and below the swirl. */
export function Y2KBackdropLayer({ w, h, u }: { w: number; h: number; u: number }) {
  // Zara bokeh: [x, y, radius] as fractions of the screen / unit size.
  const bokeh: [number, number, number][] = [
    [0.88, 0.32, 0.09],
    [0.78, 0.4, 0.05],
    [0.93, 0.47, 0.06],
    [0.7, 0.29, 0.035],
    [0.85, 0.58, 0.04],
    [0.2, 0.74, 0.05],
    [0.32, 0.8, 0.03],
    [0.12, 0.66, 0.025],
  ];

  return (
    <G>
      {/* Sebastian tech grid, top-left corner */}
      <G opacity={0.22}>
        {[0.06, 0.13, 0.2, 0.27].map((x) => (
          <Line key={`v${x}`} x1={w * x} y1={h * 0.1} x2={w * x} y2={h * 0.34} stroke={techBlue} strokeWidth={0.8} />
        ))}
        {[0.14, 0.2, 0.26, 0.31].map((y) => (
          <Line key={`h${y}`} x1={w * 0.02} y1={h * y} x2={w * 0.33} y2={h * y} stroke={techBlue} strokeWidth={0.8} />
        ))}
      </G>

      {/* Sebastian swooshes across the whole screen */}
      <G opacity={0.3}>
        <Path
          d={`M ${-w * 0.1} ${h * 0.42} C ${w * 0.3} ${h * 0.3}, ${w * 0.7} ${h * 0.55}, ${w * 1.1} ${h * 0.38}`}
          stroke={techBlue}
          strokeWidth={1}
          fill="none"
        />
        <Path
          d={`M ${-w * 0.1} ${h * 0.47} C ${w * 0.35} ${h * 0.36}, ${w * 0.65} ${h * 0.6}, ${w * 1.1} ${h * 0.44}`}
          stroke={techBlue}
          strokeWidth={0.7}
          fill="none"
        />
      </G>

      {/* Zara bokeh: soft discs with a slightly brighter rim (EXPERIMENT_ROUGH: dithered pixels, hand-drawn rim) */}
      {bokeh.map(([x, y, r], i) =>
        EXPERIMENT_ROUGH ? (
          <G key={i}>
            <Path d={wobblyEllipse(w * x, h * y, u * r, u * r, 40 + i, 12)} fill={`url(#${ROUGH_IDS.limeDither})`} />
            <Path
              d={wobblyEllipse(w * x, h * y, u * r, u * r, 40 + i, 12)}
              fill="none"
              stroke={limeSoft}
              strokeWidth={1.5}
              strokeLinejoin="miter"
              opacity={0.8}
            />
          </G>
        ) : (
          <G key={i}>
            <Circle cx={w * x} cy={h * y} r={u * r} fill={i % 2 ? limeSoft : lime} opacity={0.3} />
            <Circle cx={w * x} cy={h * y} r={u * r} fill="none" stroke={limeSoft} strokeWidth={1.5} opacity={0.55} />
          </G>
        ),
      )}
    </G>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// 2) EXPERIMENT_TECHNO
// ═════════════════════════════════════════════════════════════════════════════

export const EXPERIMENT_TECHNO = false;

/** Kasander rainbow stripe colours, outermost first. */
const STRIPES = ['#E0338F', '#F28A1C', '#FFD500', '#FFFFFF', '#3FC6E8'];

/** Kasander-style rainbow racetrack winding across the lower background, drawn as stacked strokes. */
export function TechnoRibbon({ w, h, u }: { w: number; h: number; u: number }) {
  const d =
    `M ${-20} ${h * 0.9} L ${w * 0.28} ${h * 0.9} L ${w * 0.28} ${h * 0.76} ` +
    `L ${w * 0.64} ${h * 0.76} L ${w * 0.64} ${h * 0.84} L ${w + 20} ${h * 0.84}`;
  const widths = [0.08, 0.064, 0.048, 0.032, 0.014];
  return (
    <G opacity={0.75}>
      {STRIPES.map((color, i) => (
        <Path
          key={color}
          d={d}
          stroke={color}
          strokeWidth={u * widths[i]}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="butt"
        />
      ))}
    </G>
  );
}

/** Modjo record grooves, laid inside a round disc of the given diameter. */
export function VinylGrooves({ size }: { size: number }) {
  if (size <= 0) return null;
  const r = size / 2;
  // sheen: two faint light wedges, like light catching a record
  const arc = (a0: number, a1: number, rr: number) => {
    const p = (a: number) => `${r + rr * Math.cos((a * Math.PI) / 180)} ${r + rr * Math.sin((a * Math.PI) / 180)}`;
    return `M ${p(a0)} A ${rr} ${rr} 0 0 1 ${p(a1)}`;
  };
  return (
    <Svg width={size} height={size} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
      {[0.94, 0.86, 0.78, 0.7, 0.62, 0.54, 0.46].map((f) => (
        <Circle key={f} cx={r} cy={r} r={r * f} stroke="#000000" strokeOpacity={0.3} strokeWidth={1} fill="none" />
      ))}
      <Path d={arc(-150, -110, r * 0.72)} stroke="#FFFFFF" strokeOpacity={0.1} strokeWidth={r * 0.36} fill="none" />
      <Path d={arc(30, 70, r * 0.72)} stroke="#FFFFFF" strokeOpacity={0.1} strokeWidth={r * 0.36} fill="none" />
    </Svg>
  );
}

/** Row of little coloured Kasander arrows. */
export function ArrowRow({ count = 3 }: { count?: number }) {
  return (
    <Text style={{ marginLeft: 8, fontSize: 15, lineHeight: 18, fontWeight: '700' }}>
      {Array.from({ length: count }, (_, i) => (
        <Text key={i} style={{ color: STRIPES[(i + 1) % STRIPES.length] }}>
          {i ? ' ›' : '›'}
        </Text>
      ))}
    </Text>
  );
}

/** Pixel font for counters (Silkscreen, loaded in retro.ts). */
export const technoCounter: TextStyle = { fontFamily: 'Silkscreen_400Regular', fontSize: 11, letterSpacing: 1 };

/** CD-player style track number: "01/03" */
export function trackLabel(current: number, total: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(current)}/${pad(total)}`;
}

// ═════════════════════════════════════════════════════════════════════════════
// 3) EXPERIMENT_ROUGH
// ═════════════════════════════════════════════════════════════════════════════

export const EXPERIMENT_ROUGH = false;

/** Small seeded random generator, so the hand-drawn wobble is the same on every render. */
function seeded(seed: number) {
  let t = seed * 7919 + 1;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * An ellipse drawn like a steady hand with a mouse: a closed polygon of `segments` straight sides whose
 * radius drifts a little (`amp` = fraction of the radius). Same seed + segments = same wobble, so shapes
 * drawn at different radii with one seed stay parallel.
 */
export function wobblyEllipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  segments = 40,
  amp = 0.018,
) {
  const rand = seeded(seed);
  const p1 = rand() * 6.28,
    p2 = rand() * 6.28;
  let d = '';
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const j = 1 + amp * (0.6 * Math.sin(a * 3 + p1) + 0.3 * Math.sin(a * 7 + p2) + 0.4 * (rand() - 0.5));
    d += `${i ? 'L' : 'M'}${(cx + rx * j * Math.cos(a)).toFixed(1)} ${(cy + ry * j * Math.sin(a)).toFixed(1)} `;
  }
  return d + 'Z';
}

export const ROUGH_IDS = {
  dither50: 'kycDither50',
  dither25: 'kycDither25',
  limeDither: 'kycLimeDither',
  scanlines: 'kycScanlines',
  grain: 'kycGrain',
};

/** Pixel patterns: ordered dither (2×2pt cells), scanlines and grain. Put inside the backdrop's <Svg>. */
export function RoughPatterns({ shade }: { shade: string }) {
  const rand = seeded(99);
  const specks = Array.from({ length: 90 }, () => ({
    x: Math.floor(rand() * 64),
    y: Math.floor(rand() * 64),
    light: rand() < 0.4,
  }));
  return (
    <>
      {/* 50% checkerboard */}
      <Pattern id={ROUGH_IDS.dither50} width={4} height={4} patternUnits="userSpaceOnUse">
        <Rect x={0} y={0} width={2} height={2} fill={shade} />
        <Rect x={2} y={2} width={2} height={2} fill={shade} />
      </Pattern>
      {/* 25% */}
      <Pattern id={ROUGH_IDS.dither25} width={4} height={4} patternUnits="userSpaceOnUse">
        <Rect x={0} y={0} width={2} height={2} fill={shade} />
      </Pattern>
      <Pattern id={ROUGH_IDS.limeDither} width={4} height={4} patternUnits="userSpaceOnUse">
        <Rect x={0} y={0} width={2} height={2} fill={lime} opacity={0.75} />
      </Pattern>
      {/* CRT scanlines: one dark row in every three */}
      <Pattern id={ROUGH_IDS.scanlines} width={4} height={3} patternUnits="userSpaceOnUse">
        <Rect x={0} y={0} width={4} height={1} fill="#000000" opacity={0.28} />
      </Pattern>
      {/* grain: scattered single pixels */}
      <Pattern id={ROUGH_IDS.grain} width={64} height={64} patternUnits="userSpaceOnUse">
        {specks.map((p, i) => (
          <Rect
            key={i}
            x={p.x}
            y={p.y}
            width={1}
            height={1}
            fill={p.light ? '#FFFFFF' : '#000000'}
            opacity={p.light ? 0.16 : 0.35}
          />
        ))}
      </Pattern>
    </>
  );
}
