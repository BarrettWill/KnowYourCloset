import { Stack } from 'expo-router';

import { SuggestScreen } from '../SuggestScreen';

export default function Suggest() {
  return (
    <>
      <Stack.Screen options={{ title: 'suggest an outfit · Know Your Closet' }} />
      <SuggestScreen />
    </>
  );
}
