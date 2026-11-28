import { Redirect } from 'expo-router';

/** Any address that isn't a page goes back to the outfit builder. */
export default function NotFound() {
  return <Redirect href="/" />;
}
