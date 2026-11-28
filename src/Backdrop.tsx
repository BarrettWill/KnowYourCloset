import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';

import {
  EXPERIMENT_ROUGH,
  EXPERIMENT_TECHNO,
  EXPERIMENT_Y2K,
  ROUGH_IDS,
  RoughPatterns,
  TechnoRibbon,
  wobblyEllipse,
  Y2KBackdropLayer,
} from './experiment'; // EXPERIMENT_Y2K, EXPERIMENT_TECHNO, EXPERIMENT_ROUGH
import { colors } from './retro';

/** Full-screen Gabocorp-style scenery: periwinkle arcs, a moon circle, black swirl and pebbles. */
export function Backdrop() {
  const { width: w, height: h } = useWindowDimensions();
  const u = Math.min(w, 560); // keep shapes phone-scaled on wide browser windows

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.navy, overflow: 'hidden' }]}>
      <Svg width={w} height={h}>
        {EXPERIMENT_ROUGH ? <RoughScenery w={w} h={h} u={u} /> : <SmoothScenery w={w} h={h} u={u} />}
      </Svg>
    </View>
  );
}

type Size = { w: number; h: number; u: number };

/** The experiment layers drawn between the moon and the swirl. */
function ExperimentLayers({ w, h, u }: Size) {
  return (
    <>
      {/* EXPERIMENT_Y2K: Sebastian tech lines + Zara bokeh (see src/experiment.tsx) */}
      {EXPERIMENT_Y2K && <Y2KBackdropLayer w={w} h={h} u={u} />}

      {/* EXPERIMENT_TECHNO: Kasander rainbow racetrack (see src/experiment.tsx) */}
      {EXPERIMENT_TECHNO && <TechnoRibbon w={w} h={h} u={u} />}
    </>
  );
}

/** The original clean vector version. */
function SmoothScenery({ w, h, u }: Size) {
  return (
    <>
      {/* the big sweeping arcs ("welcome" page) */}
      <Circle cx={w * 0.72} cy={h * 1.05} r={u * 1.05} stroke={colors.periwinkle} strokeWidth={u * 0.2} fill="none" />
      <Circle cx={w * 0.72} cy={h * 1.05} r={u * 0.55} stroke={colors.periwinkle} strokeWidth={u * 0.14} fill="none" />

      {/* moon peeking in from the right edge */}
      <Circle cx={w + u * 0.04} cy={h * 0.17} r={u * 0.2} fill={colors.periwinkle} />

      <ExperimentLayers w={w} h={h} u={u} />

      {/* black swirl ("our.work" page) */}
      <G transform={`rotate(-32 ${w * 0.5} ${h * 0.52})`}>
        <Ellipse
          cx={w * 0.5}
          cy={h * 0.52}
          rx={u * 0.62}
          ry={u * 0.3}
          stroke={colors.black}
          strokeWidth={u * 0.07}
          fill="none"
        />
        <Ellipse
          cx={w * 0.52}
          cy={h * 0.52}
          rx={u * 0.32}
          ry={u * 0.14}
          stroke={colors.black}
          strokeWidth={u * 0.05}
          fill="none"
        />
      </G>

      {/* pebbles, bottom left */}
      <G transform={`rotate(-24 ${u * 0.2} ${h * 0.9})`}>
        <Ellipse cx={u * 0.06} cy={h * 0.86} rx={u * 0.12} ry={u * 0.045} fill={colors.black} />
        <Ellipse cx={u * 0.3} cy={h * 0.86} rx={u * 0.11} ry={u * 0.045} fill={colors.black} />
        <Ellipse cx={u * 0.1} cy={h * 0.93} rx={u * 0.12} ry={u * 0.05} fill={colors.black} />
        <Ellipse cx={u * 0.36} cy={h * 0.94} rx={u * 0.12} ry={u * 0.05} fill={colors.black} />
      </G>
    </>
  );
}

/**
 * EXPERIMENT_ROUGH: the same scene, made by hand. Wobbly faceted outlines, dithered shading instead of
 * smooth fades, hard unblurred shadows, a misregistered print offset, then scanlines + grain on top.
 */
function RoughScenery({ w, h, u }: Size) {
  const arcCx = w * 0.72;
  const arcCy = h * 1.05;
  // A stroked wobbly ring, plus dithered shading bands along its inner edge (darkest at the edge).
  const ring = (r: number, sw: number, seed: number) => (
    <G key={seed}>
      <Path d={wobblyEllipse(arcCx, arcCy, r, r, seed, 64)} stroke={colors.periwinkle} strokeWidth={sw} fill="none" />
      <Path
        d={wobblyEllipse(arcCx, arcCy, r - sw * 0.36, r - sw * 0.36, seed, 64)}
        stroke={`url(#${ROUGH_IDS.dither50})`}
        strokeWidth={sw * 0.28}
        fill="none"
      />
      <Path
        d={wobblyEllipse(arcCx, arcCy, r - sw * 0.08, r - sw * 0.08, seed, 64)}
        stroke={`url(#${ROUGH_IDS.dither25})`}
        strokeWidth={sw * 0.28}
        fill="none"
      />
    </G>
  );

  const moonCx = w + u * 0.04;
  const moonCy = h * 0.17;
  const moonR = u * 0.2;
  const shadow = 6; // hard drop-shadow offset

  // swirl: the same two wobbly ovals drawn twice, magenta first and slightly off, like a misaligned print run
  const swirl = (color: string, dx: number, dy: number) => (
    <G transform={`translate(${dx} ${dy}) rotate(-32 ${w * 0.5} ${h * 0.52})`}>
      <Path
        d={wobblyEllipse(w * 0.5, h * 0.52, u * 0.62, u * 0.3, 7, 44)}
        stroke={color}
        strokeWidth={u * 0.07}
        fill="none"
      />
      <Path
        d={wobblyEllipse(w * 0.52, h * 0.52, u * 0.32, u * 0.14, 8, 30)}
        stroke={color}
        strokeWidth={u * 0.05}
        fill="none"
      />
    </G>
  );

  const pebbles: [number, number, number, number][] = [
    [u * 0.06, h * 0.86, u * 0.12, u * 0.045],
    [u * 0.3, h * 0.86, u * 0.11, u * 0.045],
    [u * 0.1, h * 0.93, u * 0.12, u * 0.05],
    [u * 0.36, h * 0.94, u * 0.12, u * 0.05],
  ];

  return (
    <>
      <Defs>
        <RoughPatterns shade={colors.navy} />
      </Defs>

      {/* the big sweeping arcs */}
      {ring(u * 1.05, u * 0.2, 1)}
      {ring(u * 0.55, u * 0.14, 2)}

      {/* moon: hard black shadow, flat disc, dithered shading leaving a lit rim at the upper left */}
      <Path d={wobblyEllipse(moonCx - shadow, moonCy + shadow, moonR, moonR, 3, 28)} fill={colors.black} />
      <Path d={wobblyEllipse(moonCx, moonCy, moonR, moonR, 3, 28)} fill={colors.periwinkle} />
      <Path
        d={wobblyEllipse(moonCx + moonR * 0.14, moonCy + moonR * 0.14, moonR * 0.86, moonR * 0.86, 3, 28)}
        fill={`url(#${ROUGH_IDS.dither25})`}
      />

      <ExperimentLayers w={w} h={h} u={u} />

      {/* black swirl with a magenta misregistration */}
      {swirl('#8E1F6A', 4, 3)}
      {swirl(colors.black, 0, 0)}

      {/* pebbles: chunky few-sided shapes */}
      <G transform={`rotate(-24 ${u * 0.2} ${h * 0.9})`}>
        {pebbles.map(([cx, cy, rx, ry], i) => (
          <Path key={i} d={wobblyEllipse(cx, cy, rx, ry, 20 + i, 11, 0.06)} fill={colors.black} />
        ))}
      </G>

      {/* CRT scanlines + pixel grain over the whole background */}
      <Rect x={0} y={0} width={w} height={h} fill={`url(#${ROUGH_IDS.scanlines})`} />
      <Rect x={0} y={0} width={w} height={h} fill={`url(#${ROUGH_IDS.grain})`} />
    </>
  );
}
