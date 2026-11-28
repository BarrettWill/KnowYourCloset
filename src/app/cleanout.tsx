import { Stack } from 'expo-router';

import { CleanoutScreen } from '../CleanoutScreen';

export default function Cleanout() {
  return (
    <>
      <Stack.Screen options={{ title: 'closet cleanout · Know Your Closet' }} />
      <CleanoutScreen />
    </>
  );
}
