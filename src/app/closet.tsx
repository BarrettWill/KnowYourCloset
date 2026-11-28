import { Stack } from 'expo-router';

import { RackScreen } from '../RackScreen';

export default function Closet() {
  return (
    <>
      <Stack.Screen options={{ title: 'closet · Know Your Closet' }} />
      <RackScreen />
    </>
  );
}
