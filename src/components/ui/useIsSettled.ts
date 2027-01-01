import { useEffect, useState } from 'react';

/** Cobre o segundo toque de um toque duplo, mesmo lento. */
export const SETTLE_MS = 700;

/**
 * Diz se o que está na tela já está ali há tempo suficiente para um toque ser de propósito. `key` identifica
 * o que está na tela; `null` quando não há o que proteger.
 */
export function useIsSettled(key: string | null): boolean {
  const [settledKey, setSettledKey] = useState<string | null>(null);

  useEffect(() => {
    if (key === null) return undefined;
    const timer = setTimeout(() => setSettledKey(key), SETTLE_MS);
    return () => {
      clearTimeout(timer);
      setSettledKey(null);
    };
  }, [key]);

  return key === null || settledKey === key;
}
