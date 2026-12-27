import { fireEvent, render, screen } from '@testing-library/react-native';

import type { TrendDay } from '@/features/readings/useReadingsTrend';

import { TrendChart } from './TrendChart';

interface ChartProps { data: { label: string; value?: number }[]; data2: { value?: number }[]; strokeDashArray?: number[]; strokeDashArray2?: number[]; yAxisLabelWidth: number; xAxisLabelsHeight: number; initialSpacing: number; spacing: number; endSpacing: number; formatYLabel: (label: string) => string }
const mockLineChart = jest.fn((_props: ChartProps) => null);
jest.mock('react-native-gifted-charts', () => ({
  LineChart: (props: ChartProps) => mockLineChart(props),
}));

let mockFontScale = 1;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true, default: () => ({ width: 412, height: 915, scale: 2, fontScale: mockFontScale }),
}));
beforeEach(() => { mockFontScale = 1; });

const points = (count: number): TrendDay[] => Array.from({ length: count }, (_, index) => ({
  label: `dia-${index + 1}`, averageSystolic: 120, averageDiastolic: 80,
}) as TrendDay);

const average7d = { systolic: 128, diastolic: 82, readingCount: 1 };
const average30d = { systolic: 131, diastolic: 84, readingCount: 74 };

async function shownLabels(width: number, days: '7 dias' | '30 dias'): Promise<string[]> {
  await render(<TrendChart trend7d={points(7)} trend30d={points(30)} average7d={average7d} average30d={average30d} isLoading={false} />);
  await fireEvent.press(screen.getByLabelText(`Ver tendência dos últimos ${days}`));
  await fireEvent(screen.getByRole('image'), 'layout', { nativeEvent: { layout: { width } } });
  const { data } = mockLineChart.mock.calls.at(-1)![0];
  return data.map(({ label }) => label).filter((label) => label !== '');
}

test('mostra e anuncia a média do período escolhido', async () => {
  await render(<TrendChart trend7d={points(1)} trend30d={points(30)} average7d={average7d} average30d={average30d} isLoading={false} />);
  expect(screen.getByLabelText('Média dos últimos 7 dias: 128 por 82 milímetros de mercúrio, 1 medição')).toBeTruthy();
  expect(screen.getByText('128/82 mmHg')).toBeTruthy();

  await fireEvent.press(screen.getByLabelText('Ver tendência dos últimos 30 dias'));
  expect(screen.getByLabelText('Média dos últimos 30 dias: 131 por 84 milímetros de mercúrio, 74 medições')).toBeTruthy();
});

test('sem medições no período, não mostra média', async () => {
  await render(<TrendChart trend7d={[]} trend30d={[]} average7d={null} average30d={null} isLoading={false} />);
  expect(screen.queryByText(/Média/)).toBeNull();
});

test('o dia sem medição fica no eixo sem ponto, e as duas linhas têm traços diferentes', async () => {
  const [first, second, ...rest] = points(7);
  const days = [first!, { ...second!, averageSystolic: null, averageDiastolic: null }, ...rest];
  await render(<TrendChart trend7d={days} trend30d={[]} average7d={average7d} average30d={null} isLoading={false} />);
  await fireEvent(screen.getByRole('image'), 'layout', { nativeEvent: { layout: { width: 346 } } });
  const chart = mockLineChart.mock.calls.at(-1)![0];
  expect(chart.data.map(({ value }) => value)).toEqual([120, undefined, 120, 120, 120, 120, 120]);
  expect(chart.data2.map(({ value }) => value)).toEqual([80, undefined, 80, 80, 80, 80, 80]);
  expect(chart.strokeDashArray2).not.toEqual(chart.strokeDashArray);
});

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
