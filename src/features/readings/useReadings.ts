import type { FirestoreError } from 'firebase/firestore';
import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

import { useSession } from '@/features/auth/useSession';
import { logError } from '@/lib/logger';

import type { OlderReadings } from './history-windows';
import { isPauseOff } from './reading-sync-status';
import { subscribeReadings, type ReadingListItem } from './readings.repo';

export type { ReadingListItem } from './readings.repo';

export interface UseReadingsResult {
  readings: ReadingListItem[];
  isLoading: boolean;
  error: string | null;
  /** O servidor já confirmou a lista desde que esta parte da tela abriu; perder a rede depois não a invalida. */
  isServerConfirmed: boolean;
  /** `readings` começa só com as medições recentes, ou com as últimas que houver: o que falta antes delas. */
  older: OlderReadings;
  /** Traz mais um trecho, para todas as partes da tela. Pode ser chamado à vontade. */
  loadOlder: () => void;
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

type ReadingsState = Omit<UseReadingsResult, 'loadOlder'>;

interface SharedReadings {
  /** Aqui, `isServerConfirmed` é o do último aviso; cada parte da tela guarda a sua confirmação. */
  state: ReadingsState;
  listeners: Set<() => void>;
  close: () => void;
  loadOlder: () => void;
}

const SIGNED_OUT: ReadingsState = { readings: [], isLoading: false, error: null, isServerConfirmed: false, older: 'none' };
const LOADING: ReadingsState = { ...SIGNED_OUT, isLoading: true };

/**
 * Uma escuta por sessão, dividida por todas as partes da tela que usam o histórico: cada escuta a mais
 * refaria a mesma lista a cada medição. A chave é o objeto do usuário, e não o uid, porque entrar de
 * novo na mesma conta é outra sessão.
 */
const shared = new Map<User, SharedReadings>();

function open(user: User, target: SharedReadings): void {
  let isOpen = true;
  const update = (state: ReadingsState): void => {
    target.state = state;
    target.listeners.forEach((notify) => notify());
  };
  const subscription = subscribeReadings(
    user.uid,
    (readings, isServerConfirmed, older) => {
      if (!isOpen) return;
      // Sem medição recente, as antigas já estão a caminho.
      update({ readings, error: null, isLoading: readings.length === 0 && older === 'more', isServerConfirmed, older });
    },
    (snapshotError) => {
      if (!isOpen) return;
      logError('readings.snapshot', new Error('reading-snapshot-failed'), { uid: user.uid });
      update({ ...target.state, error: mapFirestoreError(snapshotError), isLoading: false, older: 'none' });
    },
  );
  target.close = () => { isOpen = false; subscription.close(); };
  target.loadOlder = subscription.loadOlder;
}

function subscribe(user: User, notify: () => void): () => void {
  let target = shared.get(user);
  if (target === undefined) {
    target = { state: LOADING, listeners: new Set(), close: () => undefined, loadOlder: () => undefined };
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

/**
 * `isPaused`: para a tela que está atrás de outra. As mudanças não a redesenham, e a lista em dia aparece quando
 * ela volta; redesenhar o Histórico escondido somava uma travada a cada medição salva em Registrar.
 */
export function useReadings({ isPaused = false }: { isPaused?: boolean } = {}): UseReadingsResult {
  const { user } = useSession();
  const [confirmedFor, setConfirmedFor] = useState<User | null>(null);
  // Sem a confirmação, continua acompanhando: se a rede cair depois, a tela precisa saber que ela veio.
  const shouldSkip = isPaused && confirmedFor === user;
  const shouldSkipNow = useRef(shouldSkip);
  // No próprio commit: um aviso que chegasse antes do efeito comum se perderia.
  useLayoutEffect(() => { shouldSkipNow.current = shouldSkip; }, [shouldSkip]);
  const state = useSyncExternalStore(
    useCallback((notify: () => void) => (user === null ? () => undefined : subscribe(user, () => {
      if (!shouldSkipNow.current || isPauseOff()) notify();
    })), [user]),
    () => (user === null ? SIGNED_OUT : shared.get(user)?.state ?? LOADING),
    () => (user === null ? SIGNED_OUT : LOADING),
  );
  if (state.isServerConfirmed && confirmedFor !== user) setConfirmedFor(user);
  const loadOlder = useCallback(() => { if (user !== null) shared.get(user)?.loadOlder(); }, [user]);
  return { ...state, isServerConfirmed: state.isServerConfirmed || (user !== null && confirmedFor === user), loadOlder };
}
