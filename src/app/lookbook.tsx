import { Stack } from 'expo-router';

import { LookbookScreen } from '../LookbookScreen';

export default function Lookbook() {
  return (
    <>
      <Stack.Screen options={{ title: 'saved looks · Know Your Closet' }} />
      <LookbookScreen />
    </>
  );
}
