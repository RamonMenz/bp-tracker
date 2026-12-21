import { Redirect } from 'expo-router';

import { useSession } from '@/features/auth/useSession';

export default function RecordLink() {
  const { user } = useSession();
  if (user === null) return <Redirect href="/(auth)/sign-in" />;
  return <Redirect href={{ pathname: '/(app)', params: { autoFocus: 'systolic' } }} />;
}
