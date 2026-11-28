import { Stack } from 'expo-router';

import { CalendarScreen } from '../CalendarScreen';

export default function Calendar() {
  return (
    <>
      <Stack.Screen options={{ title: 'calendar · Know Your Closet' }} />
      <CalendarScreen />
    </>
  );
}
