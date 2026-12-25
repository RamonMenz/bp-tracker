import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { dayKey, startOfDay } from '@/lib/datetime';

/**
 * O dia de hoje, à meia-noite local; muda de valor só quando o dia muda.
 *
 * As abas ficam montadas por dias, com o app em segundo plano ou aberto no navegador. Sem isto, "Hoje" e
 * as janelas de sete e trinta dias só se atualizariam quando chegasse outra medição.
 */
export function useToday(): Date {
  const [today, setToday] = useState(() => startOfDay(new Date()));

  useEffect(() => {
    let midnight: ReturnType<typeof setTimeout>;

    function waitForMidnight(): void {
      clearTimeout(midnight);
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      midnight = setTimeout(refresh, next.getTime() - now.getTime());
    }

    function refresh(): void {
      const current = startOfDay(new Date());
      setToday((previous) => (dayKey(previous) === dayKey(current) ? previous : current));
      waitForMidnight();
    }

    waitForMidnight();
    // O relógio do timer não anda com o celular dormindo; ao voltar, confere de novo.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(midnight);
      subscription.remove();
    };
  }, []);

  return today;
}
