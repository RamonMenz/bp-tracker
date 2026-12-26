import { fireEvent, render, screen } from '@testing-library/react-native';

import type { TrendPoint } from '@/features/readings/useReadingsTrend';

import { TrendChart } from './TrendChart';

interface ChartProps { data: { label: string }[]; yAxisLabelWidth: number; xAxisLabelsHeight: number; initialSpacing: number; spacing: number; endSpacing: number; formatYLabel: (label: string) => string }
const mockLineChart = jest.fn((_props: ChartProps) => null);
jest.mock('react-native-gifted-charts', () => ({
  LineChart: (props: ChartProps) => mockLineChart(props),
}));

let mockFontScale = 1;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true, default: () => ({ width: 412, height: 915, scale: 2, fontScale: mockFontScale }),
}));
beforeEach(() => { mockFontScale = 1; });

const points = (count: number): TrendPoint[] => Array.from({ length: count }, (_, index) => ({
  label: `dia-${index + 1}`, averageSystolic: 120, averageDiastolic: 80,
}) as TrendPoint);

async function shownLabels(width: number, days: '7 dias' | '30 dias'): Promise<string[]> {
  await render(<TrendChart trend7d={points(7)} trend30d={points(30)} isLoading={false} />);
  await fireEvent.press(screen.getByLabelText(`Ver tendência dos últimos ${days}`));
  await fireEvent(screen.getByRole('image'), 'layout', { nativeEvent: { layout: { width } } });
  const { data } = mockLineChart.mock.calls.at(-1)![0];
  return data.map(({ label }) => label).filter((label) => label !== '');
}

test('no celular, 30 dias mostram só as datas que cabem, terminando na mais recente', async () => {
  const labels = await shownLabels(346, '30 dias');
  expect(labels.length).toBeGreaterThan(3);
  // Espaço entre rótulos vizinhos na área de plotagem, na fonte padrão.
  expect((346 - 78) / labels.length).toBeGreaterThanOrEqual(30);
  expect(labels.at(-1)).toBe('dia-30');
});

test('com espaço, todas as datas aparecem', async () => {
  expect(await shownLabels(346, '7 dias')).toHaveLength(7);
  expect(await shownLabels(1200, '30 dias')).toHaveLength(30);
});

test('com a fonte do sistema maior, menos datas, sem perder a mais recente', async () => {
  mockFontScale = 2;
  const labels = await shownLabels(346, '7 dias');
  expect(labels.length).toBeLessThan(7);
  expect(labels.at(-1)).toBe('dia-7');
});

test('com a fonte do sistema no máximo, o eixo reserva espaço para o número inteiro e o gráfico não vaza', async () => {
  // Medido no emulador: com 38 dp fixos, a marca de 220 aparecia como "22".
  mockFontScale = 2;
  await shownLabels(346, '7 dias');
  const chart = mockLineChart.mock.calls.at(-1)![0];
  expect(chart.yAxisLabelWidth).toBe(76);
  expect(chart.xAxisLabelsHeight).toBe(36);
  expect(chart.yAxisLabelWidth + chart.initialSpacing + chart.spacing * 6 + chart.endSpacing).toBeCloseTo(346);
  expect(chart.formatYLabel('220.0')).toBe('220');
});
