import { useEffect, useState } from 'react';

/** Tempo de espera pelo servidor antes de dizer que está demorando. */
export const SLOW_NOTICE_DELAY_MS = 10_000;

/** A operação em andamento já passou do tempo normal, sem resposta. */
export function useIsSlow(isBusy: boolean): boolean {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!isBusy) return;
    const timer = setTimeout(() => setIsSlow(true), SLOW_NOTICE_DELAY_MS);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [isBusy]);

  return isBusy && isSlow;
}
