import { useEffect } from 'react';

import { useReadings, type ReadingListItem } from './useReadings';

export interface UseReadingResult {
  /** `undefined` se ela não estiver na conta. */
  reading: ReadingListItem | undefined;
  isLoading: boolean;
  error: string | null;
}

/**
 * Uma medição, da mesma lista que alimenta o Histórico: funciona sem rede e não custa uma leitura a mais.
 * `isActive`: enquanto a tela está à vista, procura também nas antigas ainda não trazidas.
 */
export function useReading(id: string, isActive: boolean): UseReadingResult {
  const { readings, isLoading, error, older, loadOlder } = useReadings();
  const reading = readings.find((item) => item.id === id);
  const isSearching = isActive && reading === undefined && error === null && older === 'more';

  // `readings` muda a cada trecho que chega: se a medição não está nele, pede o seguinte.
  useEffect(() => {
    if (isSearching) loadOlder();
  }, [isSearching, readings, loadOlder]);

  return { reading, isLoading: isLoading || isSearching, error };
}
