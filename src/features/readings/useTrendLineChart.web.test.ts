import { act, renderHook } from '@testing-library/react-native';

import { loadLineChart } from './loadLineChart';
import { CHART_PRELOAD_DELAY_MS, CHART_WAIT_MS, usePreloadTrendLineChart, useTrendLineChart } from './useTrendLineChart.web';

jest.mock('./loadLineChart', () => ({ loadLineChart: jest.fn() }));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

const mockLoad = jest.mocked(loadLineChart);
const Chart = (() => null) as unknown as Awaited<ReturnType<typeof loadLineChart>>;

beforeEach(() => {
  jest.useFakeTimers();
  mockLoad.mockReset();
});
afterEach(() => jest.useRealTimers());

// A ordem importa: depois do primeiro sucesso, o gráfico fica guardado até o fim da sessão.
test('na abertura, o gráfico só começa a ser baixado depois do formulário, e uma falha não atrapalha', async () => {
  mockLoad.mockRejectedValueOnce(new Error('rede'));
  await renderHook(() => usePreloadTrendLineChart());
  await act(async () => jest.advanceTimersByTime(CHART_PRELOAD_DELAY_MS - 1));
  expect(mockLoad).not.toHaveBeenCalled();
  await act(async () => jest.advanceTimersByTime(1));
  expect(mockLoad).toHaveBeenCalledTimes(1);
});

test('se o download falha, avisa e a nova tentativa mostra o gráfico', async () => {
  mockLoad.mockRejectedValueOnce(new Error('rede'));
  const { result } = await renderHook(() => useTrendLineChart());
  await act(async () => undefined);
  expect(result.current).toMatchObject({ LineChart: null, hasFailed: true });

  let finish: (chart: typeof Chart) => void = () => undefined;
  mockLoad.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
  await act(async () => result.current.retry());
  expect(result.current.hasFailed).toBe(false);

  await act(async () => jest.advanceTimersByTime(CHART_WAIT_MS));
  expect(result.current.hasFailed).toBe(true);

  await act(async () => finish(Chart));
  expect(result.current).toMatchObject({ LineChart: Chart, hasFailed: false });
});

test('depois de baixado, o gráfico aparece na hora', async () => {
  const { result } = await renderHook(() => useTrendLineChart());
  expect(result.current.LineChart).toBe(Chart);
  expect(mockLoad).not.toHaveBeenCalled();
});
