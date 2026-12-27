import { useSyncExternalStore } from 'react';

import type { ReadingWrite } from './readings.repo';

const initial = { pending: 0, synchronized: false, error: null as string | null };
export type ReadingSyncStatus = typeof initial;

// Só feedback da sessão, sem dados clínicos. O Firestore é dono da fila e do cache.
const statusByEpoch = new WeakMap<object, ReadingSyncStatus>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function trackReadingSync(epoch: object, write: ReadingWrite): void {
  function update(change: (previous: ReadingSyncStatus) => ReadingSyncStatus) {
    statusByEpoch.set(epoch, change(statusByEpoch.get(epoch) ?? initial));
    listeners.forEach(listener => listener());
  }

  if (write.status === 'synchronized') {
    update(previous => ({ ...previous, synchronized: true, error: null }));
    return;
  }

  update(previous => ({ pending: previous.pending + 1, synchronized: false, error: null }));
  void write.sync.then(
    () => update(previous => ({ ...previous, pending: previous.pending - 1, synchronized: true })),
    (error: Error) => update(previous => ({ ...previous, pending: previous.pending - 1, error: error.message })),
  );
}

/** Diagnóstico: minuto par com a pausa, ímpar sem. */
export const isPauseOff = () => Math.floor(Date.now() / 60_000) % 2 === 1;
let held: ReadingSyncStatus = initial;
/** Só o erro: quem não mostra o andamento não precisa redesenhar a cada etapa do envio. */
export function useReadingSyncError(epoch: object | null): string | null {
  const get = () => { if (isPauseOff()) held = (epoch && statusByEpoch.get(epoch)) || initial; return held; };
  return useSyncExternalStore(subscribe, get, () => initial).error;
}

export function useReadingSyncStatus(epoch: object | null): ReadingSyncStatus {
  return useSyncExternalStore(subscribe, () => (epoch && statusByEpoch.get(epoch)) || initial, () => initial);
}
