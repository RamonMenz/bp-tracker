import { useEffect, useState } from 'react';

/** Tempo para o servidor responder antes de avisar: ao abrir, o que está no aparelho chega primeiro. */
export const UNCONFIRMED_NOTICE_DELAY_MS = 3000;

/** O servidor ainda não confirmou a lista, e já houve tempo para isso. */
export function useIsHistoryUnconfirmed(isServerConfirmed: boolean): boolean {
  const [hasWaited, setHasWaited] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setHasWaited(true), UNCONFIRMED_NOTICE_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return hasWaited && !isServerConfirmed;
}
