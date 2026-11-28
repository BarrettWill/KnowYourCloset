import { Stack } from 'expo-router';

import { ClosetScreen } from '../ClosetScreen';

export default function Home() {
  return (
    <>
      <Stack.Screen options={{ title: 'Know Your Closet' }} />
      <ClosetScreen />
    </>
  );
}
