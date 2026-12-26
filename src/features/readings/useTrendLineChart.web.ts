import { useEffect, useState } from 'react';
import type { LineChart } from 'react-native-gifted-charts';

import { logError } from '@/lib/logger';

import { loadLineChart } from './loadLineChart';
import type { TrendLineChart } from './useTrendLineChart';

/** Depois disto a tela avisa. O download continua e, se terminar, o gráfico aparece sozinho. */
export const CHART_WAIT_MS = 10_000;

/** Deixa o formulário responder antes de gastar rede e processador com o gráfico. */
export const CHART_PRELOAD_DELAY_MS = 1_500;

let loaded: typeof LineChart | null = null;

async function load(): Promise<typeof LineChart> {
  loaded ??= await loadLineChart();
  return loaded;
}

/** A biblioteca do gráfico (~360 KB) fica fora do arquivo de abertura: quem só registra não espera por ela. */
export function useTrendLineChart(): TrendLineChart {
  const [chart, setChart] = useState<{ LineChart: typeof LineChart | null }>({ LineChart: loaded });
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const isReady = chart.LineChart !== null;

  useEffect(() => {
    if (isReady) return undefined;
    let isActive = true;
    const timer = setTimeout(() => setHasFailed(true), CHART_WAIT_MS);
    load()
      .then((component) => {
        if (isActive) setChart({ LineChart: component });
      })
      .catch((error: unknown) => {
        logError('readings.trendChart.load', error);
        if (isActive) setHasFailed(true);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [isReady, attempt]);

  return {
    LineChart: chart.LineChart,
    hasFailed: hasFailed && !isReady,
    retry: () => {
      setHasFailed(false);
      setAttempt((current) => current + 1);
    },
  };
}

/** Baixa o gráfico logo depois da abertura, para o Histórico não esperar nem depender da rede mais tarde. */
export function usePreloadTrendLineChart(): void {
  useEffect(() => {
    const timer = setTimeout(() => {
      // Sem aviso: o Histórico tenta de novo ao ser aberto e, lá, a falha aparece.
      load().catch((error: unknown) => logError('readings.trendChart.preload', error));
    }, CHART_PRELOAD_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
}
