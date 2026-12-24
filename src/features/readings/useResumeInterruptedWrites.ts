import { useEffect } from 'react';

import { useSession } from '@/features/auth/useSession';

import { trackReadingSync } from './reading-sync-status';
import { resumeInterruptedWrites } from './readings.repo';

/** Ao abrir o app, devolve ao Firestore as medições que ficaram só neste aparelho. */
export function useResumeInterruptedWrites(): void {
  const { user, sessionEpoch, getSessionEpoch } = useSession();

  useEffect(() => {
    if (user === null || sessionEpoch === null) return;
    void resumeInterruptedWrites(
      user.uid,
      () => getSessionEpoch() === sessionEpoch,
      (write) => trackReadingSync(sessionEpoch, write),
    );
  }, [user, sessionEpoch, getSessionEpoch]);
}
