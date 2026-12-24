import type { FirestoreError } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { useSession } from '@/features/auth/useSession';
import { logError } from '@/lib/logger';

import { subscribeReadings, type ReadingListItem } from './readings.repo';

export type { ReadingListItem } from './readings.repo';

export interface UseReadingsResult {
  readings: ReadingListItem[];
  isLoading: boolean;
  error: string | null;
  /** O servidor já confirmou a lista nesta sessão; perder a rede depois disso não a invalida. */
  isServerConfirmed: boolean;
}

const PERMISSION_MESSAGE = 'Sem permissão para ver seu histórico. Faça login novamente.';
const NETWORK_MESSAGE = 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
const GENERIC_MESSAGE = 'Não foi possível carregar seu histórico. Tente novamente.';

function mapFirestoreError(firestoreError: FirestoreError): string {
  if (firestoreError.code === 'permission-denied') {
    return PERMISSION_MESSAGE;
  }

  if (firestoreError.code === 'unavailable') {
    return NETWORK_MESSAGE;
  }

  return GENERIC_MESSAGE;
}

export function useReadings(): UseReadingsResult {
  const { user } = useSession();
  const [state, setState] = useState<UseReadingsResult & { owner: typeof user }>({
    owner: null, readings: [], isLoading: true, error: null, isServerConfirmed: false,
  });

  useEffect(() => {
    // Sincronização do listener externo, inclusive limpeza na troca/logout.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ owner: user, readings: [], isLoading: user !== null, error: null, isServerConfirmed: false });
    if (user === null) return;
    let active = true;

    const unsubscribe = subscribeReadings(
      user.uid,
      (readings, isServerConfirmed) => {
        if (!active) return;
        setState(previous => ({ owner: user, readings, error: null, isLoading: false,
          isServerConfirmed: previous.isServerConfirmed || isServerConfirmed }));
      },
      (snapshotError) => {
        if (!active) return;
        logError('readings.snapshot', new Error('reading-snapshot-failed'), { uid: user.uid });
        setState(previous => ({ ...previous, error: mapFirestoreError(snapshotError), isLoading: false }));
      },
    );

    return () => { active = false; unsubscribe(); };
  }, [user]);

  // Também protege o primeiro render da nova conta, antes do cleanup do effect.
  if (state.owner !== user) return { readings: [], isLoading: user !== null, error: null, isServerConfirmed: false };
  return { readings: state.readings, isLoading: state.isLoading, error: state.error, isServerConfirmed: state.isServerConfirmed };
}
