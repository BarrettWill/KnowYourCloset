import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { BackgroundRemoverHost } from '../bgremove/removeBackground';
import { colors, useRetroFonts } from '../retro';

export default function RootLayout() {
  const fontsLoaded = useRetroFonts();
  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: colors.navy }} />;

  return (
    <>
      <StatusBar style="light" />
      {/* Sidebar links replace the current page (like clicking links on a 90s site), so a quick fade fits best. */}
      <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.navy } }} />
      {/* hidden helper that cuts new clothing photos out of their backgrounds (iPhone only) */}
      <BackgroundRemoverHost />
    </>
  );
}
