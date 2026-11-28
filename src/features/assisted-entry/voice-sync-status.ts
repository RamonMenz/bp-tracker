import { useSyncExternalStore } from 'react';

// Apenas contagem em memória, vinculada ao epoch. Sobrevive à desmontagem da tela.
const pendingByEpoch = new WeakMap<object, number>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function trackPendingVoiceSync(epoch: object, completion: Promise<string>) {
  pendingByEpoch.set(epoch, (pendingByEpoch.get(epoch) ?? 0) + 1);
  listeners.forEach(listener => listener());
  function settle() {
    const remaining = (pendingByEpoch.get(epoch) ?? 1) - 1;
    if (remaining > 0) pendingByEpoch.set(epoch, remaining);
    else pendingByEpoch.delete(epoch);
    listeners.forEach(listener => listener());
  }
  void completion.then(settle, settle);
}

export function usePendingVoiceSync(epoch: object | null): boolean {
  return useSyncExternalStore(subscribe, () => epoch !== null && pendingByEpoch.has(epoch), () => false);
}
