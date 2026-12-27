import { useEffect } from 'react';

import { useRecentReadings } from '@/features/readings/useReadings';

import { useReminderSettings } from './useReminderSettings';

/**
 * Informa as medições à agenda de lembretes, para não avisar quem acabou de medir. Inclui as que ainda
 * não subiram e acompanha a exclusão: apagar a medição devolve o aviso.
 */
export function useSkipCoveredReminder(): void {
  const { readings, isLoading, error } = useRecentReadings();
  const { reportMeasurements } = useReminderSettings();

  useEffect(() => {
    // Lista ainda não lida não é o mesmo que nenhuma medição.
    if (isLoading || error !== null) return;
    reportMeasurements(readings.map(({ measuredAt }) => measuredAt));
  }, [readings, isLoading, error, reportMeasurements]);
}
