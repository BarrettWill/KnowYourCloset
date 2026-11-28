// Sidebar clip art. Deliberately simple: one flat fill in the page's colour, a thick black outline
// in deep navy (a softer take on the Gabocorp rings) and a single white glint (like the orbs). All drawn on a 64×64 grid.
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { colors } from './retro';

export type ArtName = 'hanger' | 'dressForm' | 'broom' | 'calendar' | 'globe' | 'garmentBag' | 'crystalBall';

export function ClipArt({ name, size }: { name: ArtName; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {ART[name]}
    </Svg>
  );
}

const ink = '#1B1440'; // deep navy rather than pure black, so the outlines read softer
const W = 2.2; // outline width

/** Section colours lifted a little toward white, for a gentler fill. */
const soft = (hex: string, amount = 0.22) => {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(mix);
  return `rgb(${r},${g},${b})`;
};
const fill = {
  green: soft(colors.fiGreen),
  teal: soft(colors.fiTeal),
  pink: soft(colors.fiPink),
  orange: soft(colors.fiOrange),
  purple: soft(colors.fiPurple),
  blue: soft(colors.fiBlue),
};

/** A coloured line with a black outline: a wide black stroke under a narrower coloured one. */
function OutlinedLine({ d, color, width = 4 }: { d: string; color: string; width?: number }) {
  return (
    <G>
      <Path d={d} stroke={ink} strokeWidth={width + W * 2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={d} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </G>
  );
}

const Glint = ({ x, y, r = 3 }: { x: number; y: number; r?: number }) => <Circle cx={x} cy={y} r={r} fill="#FFFFFF" />;

const ART: Record<ArtName, React.ReactNode> = {
  // outfit builder: dress form on a stand
  dressForm: (
    <G>
      <OutlinedLine d="M32 42 V56 M22 57 H42" color={fill.green} width={3} />
      <Path
        d="M21 8 H43 C44 15 40 19 41 25 C42 31 47 34 45 43 H19 C17 34 22 31 23 25 C24 19 20 15 21 8 Z"
        fill={fill.green}
        stroke={ink}
        strokeWidth={W}
        strokeLinejoin="round"
      />
      <Glint x={27} y={15} />
    </G>
  ),
  // closet: coat hanger
  hanger: (
    <G>
      <OutlinedLine d="M32 24 V20 C32 16 39 16 39 10 A7 7 0 0 0 25 10" color={fill.teal} />
      <OutlinedLine d="M32 24 L57 46 H7 Z" color={fill.teal} />
    </G>
  ),
  // closet cleanout: broom
  broom: (
    <G>
      <OutlinedLine d="M50 6 L34 34" color="#C98A4B" width={4} />
      <Path
        d="M30 30 L42 37 L36 58 C30 60 18 54 14 48 Z"
        fill={fill.pink}
        stroke={ink}
        strokeWidth={W}
        strokeLinejoin="round"
      />
      <Path d="M24 40 L19 50 M30 43 L26 54" stroke={ink} strokeWidth={1.5} strokeLinecap="round" />
      <Glint x={31} y={36} r={2.5} />
    </G>
  ),
  // calendar: tear-off desk calendar
  calendar: (
    <G>
      <Rect x={9} y={12} width={46} height={44} rx={5} fill="#FFFFFF" stroke={ink} strokeWidth={W} />
      <Path
        d="M9 17 A5 5 0 0 1 14 12 H50 A5 5 0 0 1 55 17 V26 H9 Z"
        fill={fill.orange}
        stroke={ink}
        strokeWidth={W}
        strokeLinejoin="round"
      />
      <OutlinedLine d="M21 7 V15 M43 7 V15" color="#FFFFFF" width={2.5} />
      <Rect x={26} y={34} width={12} height={12} rx={2} fill={fill.orange} stroke={ink} strokeWidth={1.8} />
    </G>
  ),
  // (unused since trends was replaced; kept so old links still render) ringed globe
  globe: (
    <G>
      <Circle cx={32} cy={32} r={20} fill={fill.purple} stroke={ink} strokeWidth={W} />
      <Glint x={25} y={24} />
    </G>
  ),
  // saved looks: garment bag with a heart on it
  garmentBag: (
    <G>
      <OutlinedLine d="M32 15 V10 C32 7 37 7 37 4.5 A4 4 0 0 0 29 4" color={fill.purple} width={2.5} />
      <Path
        d="M27 14 H37 L52 22 C54 23 55 25 55 27 V54 A4 4 0 0 1 51 58 H13 A4 4 0 0 1 9 54 V27 C9 25 10 23 12 22 Z"
        fill={fill.purple}
        stroke={ink}
        strokeWidth={W}
        strokeLinejoin="round"
      />
      <Path
        d="M32 48 C22 41 20 35 24 31.5 C27 29 30 30 32 33 C34 30 37 29 40 31.5 C44 35 42 41 32 48 Z"
        fill="#FFFFFF"
        stroke={ink}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Glint x={16} y={29} r={2.5} />
    </G>
  ),
  // suggest an outfit: crystal ball
  crystalBall: (
    <G>
      <Path d="M18 50 H46 L50 58 H14 Z" fill="#4A4280" stroke={ink} strokeWidth={W} strokeLinejoin="round" />
      <Circle cx={32} cy={30} r={20} fill={fill.blue} stroke={ink} strokeWidth={W} />
      <Glint x={24} y={22} r={4} />
      <Glint x={31} y={17} r={1.8} />
    </G>
  ),
};
