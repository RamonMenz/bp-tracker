import { LineChart } from 'react-native-gifted-charts';

export interface TrendLineChart {
  /** `null` enquanto a biblioteca não chegou: só acontece na Web. */
  LineChart: typeof LineChart | null;
  hasFailed: boolean;
  retry: () => void;
}

const READY: TrendLineChart = { LineChart, hasFailed: false, retry: () => undefined };

/** No Android a biblioteca do gráfico já vem no APK. O par `.web.ts` a baixa à parte. */
export function useTrendLineChart(): TrendLineChart {
  return READY;
}

export function usePreloadTrendLineChart(): void {
  // Nada a adiantar no Android.
}
