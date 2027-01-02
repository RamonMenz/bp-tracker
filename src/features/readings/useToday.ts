import { useState } from 'react';

import { dayKey, startOfDay } from '@/lib/datetime';

import { useMinuteTick } from './useMinuteTick';

/**
 * O dia de hoje, à meia-noite local; muda de valor só quando o dia muda.
 *
 * As abas ficam montadas por dias, com o app em segundo plano ou aberto no navegador. Sem isto, "Hoje" e
 * as janelas de sete e trinta dias só se atualizariam quando chegasse outra medição.
 */
export function useToday(): Date {
  const [today, setToday] = useState(() => startOfDay(new Date()));

  useMinuteTick(() => {
    const current = startOfDay(new Date());
    setToday((previous) => (dayKey(previous) === dayKey(current) ? previous : current));
  });

  return today;
}
