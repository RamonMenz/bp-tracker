import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { countLastSevenDays, type DailyCount } from '@/lib/daily-count';

import { useReadings } from './useReadings';

/**
 * Contagem dos últimos sete dias, ou `null` enquanto ela não puder ser afirmada: antes da primeira
 * medição da conta, com erro, ou sem o histórico confirmado pelo servidor — um "0" que só significa
 * "ainda não carregou" seria informação falsa.
 */
export function useDailyCount(): DailyCount[] | null {
  const { readings, isServerConfirmed, error } = useReadings();
  const [resumedAt, setResumedAt] = useState(0);

  // O app costuma passar a noite aberto em segundo plano: ao voltar, "hoje" pode ser outro dia.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setResumedAt(Date.now());
    });
    return () => subscription.remove();
  }, []);

  return useMemo(() => {
    if (!isServerConfirmed || error !== null || readings.length === 0) return null;
    return countLastSevenDays(readings, new Date());
    // `resumedAt` não entra na conta: só a refaz quando o app volta ao primeiro plano.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readings, isServerConfirmed, error, resumedAt]);
}
