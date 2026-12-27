import type { FirestoreError } from 'firebase/firestore';
import { useCallback, useState, useSyncExternalStore } from 'react';

import { useSession } from '@/features/auth/useSession';
import { logError } from '@/lib/logger';

import { subscribeReadings, type ReadingListItem } from './readings.repo';

export type { ReadingListItem } from './readings.repo';

export interface UseReadingsResult {
  readings: ReadingListItem[];
  isLoading: boolean;
  error: string | null;
  /** O servidor já confirmou a lista desde que esta parte da tela abriu; perder a rede depois não a invalida. */
  isServerConfirmed: boolean;
  /** `readings` já tem as medições recentes, e as mais antigas ainda estão chegando. */
  isLoadingOlder: boolean;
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

type User = NonNullable<ReturnType<typeof useSession>['user']>;

interface SharedReadings {
  /** Aqui, `isServerConfirmed` é o do último aviso; cada parte da tela guarda a sua confirmação. */
  state: UseReadingsResult;
  listeners: Set<() => void>;
  close: () => void;
}

const SIGNED_OUT: UseReadingsResult = { readings: [], isLoading: false, error: null, isServerConfirmed: false, isLoadingOlder: false };
const LOADING: UseReadingsResult = { ...SIGNED_OUT, isLoading: true };

/**
 * Uma escuta por sessão, dividida por todas as partes da tela que usam o histórico: cada escuta a mais
 * refaria a mesma lista a cada medição. A chave é o objeto do usuário, e não o uid, porque entrar de
 * novo na mesma conta é outra sessão.
 */
const shared = new Map<User, SharedReadings>();

function open(user: User, target: SharedReadings): void {
  let isOpen = true;
  const update = (state: UseReadingsResult): void => {
    target.state = state;
    target.listeners.forEach((notify) => notify());
  };
  const unsubscribe = subscribeReadings(
    user.uid,
    (readings, isServerConfirmed, isComplete) => {
      if (!isOpen) return;
      update({ readings, error: null, isLoading: false, isServerConfirmed, isLoadingOlder: !isComplete });
    },
    (snapshotError) => {
      if (!isOpen) return;
      logError('readings.snapshot', new Error('reading-snapshot-failed'), { uid: user.uid });
      update({ ...target.state, error: mapFirestoreError(snapshotError), isLoading: false, isLoadingOlder: false });
    },
  );
  target.close = () => { isOpen = false; unsubscribe(); };
}

function subscribe(user: User, notify: () => void): () => void {
  let target = shared.get(user);
  if (target === undefined) {
    target = { state: LOADING, listeners: new Set(), close: () => undefined };
    shared.set(user, target);
    open(user, target);
  } else if (target.state.error !== null) {
    // O SDK encerra a escuta que falhou: quem chega depois tenta de novo, para todos.
    target.close();
    target.state = { ...target.state, error: null, isLoading: true };
    target.listeners.forEach((notifyOther) => notifyOther());
    open(user, target);
  }
  const current = target;
  current.listeners.add(notify);
  return () => {
    current.listeners.delete(notify);
    if (current.listeners.size > 0) return;
    shared.delete(user);
    current.close();
  };
}

export function useReadings(): UseReadingsResult {
  const { user } = useSession();
  const state = useSyncExternalStore(
    useCallback((notify: () => void) => (user === null ? () => undefined : subscribe(user, notify)), [user]),
    () => (user === null ? SIGNED_OUT : shared.get(user)?.state ?? LOADING),
    () => (user === null ? SIGNED_OUT : LOADING),
  );
  const [confirmedFor, setConfirmedFor] = useState<User | null>(null);
  if (state.isServerConfirmed && confirmedFor !== user) setConfirmedFor(user);
  return { ...state, isServerConfirmed: state.isServerConfirmed || (user !== null && confirmedFor === user) };
}
