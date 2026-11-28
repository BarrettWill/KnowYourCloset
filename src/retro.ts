// Visual language borrowed from two 90s sites:
//  - Gabocorp Imaging (1997): midnight navy, periwinkle arcs, glossy orb buttons in black rings,
//    heavy italic "our.work" labels, thin wide-tracked type, gold rules, orange "Welcome to" box, green URL.
//  - Fashion Internet (1996): tall serif logotype, rainbow "it's all about..." tagline,
//    portrait circles with pink / orange / teal rings.
import { Platform } from 'react-native';
import { useFonts } from 'expo-font';
import { Poppins_800ExtraBold_Italic } from '@expo-google-fonts/poppins/800ExtraBold_Italic';
import { JosefinSans_300Light } from '@expo-google-fonts/josefin-sans/300Light';
import { JosefinSans_400Regular } from '@expo-google-fonts/josefin-sans/400Regular';
import { CormorantGaramond_500Medium } from '@expo-google-fonts/cormorant-garamond/500Medium';
import { Quicksand_700Bold } from '@expo-google-fonts/quicksand/700Bold';
import { Silkscreen_400Regular } from '@expo-google-fonts/silkscreen/400Regular'; // EXPERIMENT_TECHNO

export const colors = {
  navy: '#03033D',
  periwinkle: '#665EC4',
  periwinkleDeep: '#2C2777',
  periwinkleGhost: '#9A93E6',
  black: '#000000',
  white: '#FFFFFF',
  gold: '#E3B023',
  yellow: '#FFD500',
  teal: '#2AD1A3',
  urlGreen: '#1ED36B',
  orange: '#EE6A12',
  // Fashion Internet ring / caption colours
  fiPink: '#E0338F',
  fiOrange: '#F28A1C',
  fiPurple: '#9B4FD1',
  fiGreen: '#6BB52F',
  fiTeal: '#1FA7A0',
  fiBlue: '#3A7BD5',
};

export const taglineColors = [
  colors.fiOrange,
  colors.fiPink,
  colors.fiPurple,
  colors.fiGreen,
  colors.fiTeal,
  colors.fiBlue,
];

export const fonts = {
  heavyItalic: 'Poppins_800ExtraBold_Italic', // Gabocorp "our.work"
  thin: 'JosefinSans_300Light', // Gabocorp body / tracked headings
  regular: 'JosefinSans_400Regular',
  logo: 'CormorantGaramond_500Medium', // Fashion Internet logotype
  caption: 'Quicksand_700Bold', // Fashion Internet's rounded clip-art captions
  times: Platform.select({ web: '"Times New Roman", Times, serif', default: 'Times New Roman' }), // 1996 footer copy
};

export function useRetroFonts() {
  const [loaded] = useFonts({
    Poppins_800ExtraBold_Italic,
    JosefinSans_300Light,
    JosefinSans_400Regular,
    CormorantGaramond_500Medium,
    Quicksand_700Bold,
    Silkscreen_400Regular, // EXPERIMENT_TECHNO
  });
  return loaded;
}

/** Hard, offset drop shadow like the rendered GIF text on Gabocorp. */
export const hardShadow = {
  textShadowColor: 'rgba(0,0,0,0.85)',
  textShadowOffset: { width: 2, height: 2 },
  textShadowRadius: 0,
};
