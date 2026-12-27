import { useMemo } from 'react';

import { countLastSevenDays, type DailyCount } from '@/lib/daily-count';

import { useRecentReadings } from './useReadings';
import { useToday } from './useToday';

/**
 * Contagem dos últimos sete dias, ou `null` enquanto ela não puder ser afirmada: antes da primeira
 * medição da conta, com erro, ou sem o histórico confirmado pelo servidor — um "0" que só significa
 * "ainda não carregou" seria informação falsa.
 */
export function useDailyCount(): DailyCount[] | null {
  const { readings, isServerConfirmed, error } = useRecentReadings();
  const today = useToday();

  return useMemo(() => {
    if (!isServerConfirmed || error !== null || readings.length === 0) return null;
    return countLastSevenDays(readings, today);
  }, [readings, isServerConfirmed, error, today]);
}
