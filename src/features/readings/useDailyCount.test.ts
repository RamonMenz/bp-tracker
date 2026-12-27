import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { useDailyCount } from './useDailyCount';
import type { UseReadingsResult } from './useReadings';

const reading = { measuredAt: new Date(2026, 11, 24, 22) } as UseReadingsResult['readings'][number];
let mockReadings: UseReadingsResult;
jest.mock('./useReadings', () => ({ useReadings: () => mockReadings }));

let changeAppState: (state: AppStateStatus) => void;
const remove = jest.fn();

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 24, 23, 0) });
  mockReadings = { readings: [reading], isLoading: false, error: null, isServerConfirmed: true, older: 'none', loadOlder: jest.fn() };
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeAppState = listener as (state: AppStateStatus) => void;
    return { remove } as unknown as ReturnType<typeof AppState.addEventListener>;
  });
});
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); });

test('ao voltar no dia seguinte, a medição de ontem deixa de contar como hoje', async () => {
  const { result, unmount } = await renderHook(useDailyCount);
  expect(result.current?.map(day => day.count)).toEqual([0, 0, 0, 0, 0, 0, 1]);

  jest.setSystemTime(new Date(2026, 11, 25, 7, 0));
  await act(() => changeAppState('active'));
  expect(result.current?.map(day => day.count)).toEqual([0, 0, 0, 0, 0, 1, 0]);

  await unmount();
  expect(remove).toHaveBeenCalled();
});

test.each<[string, Partial<UseReadingsResult>]>([
  ['conta sem nenhuma medição', { readings: [] }],
  ['histórico ainda não confirmado pelo servidor', { isServerConfirmed: false }],
  ['erro ao carregar', { error: 'Sem conexão' }],
])('não afirma contagem com %s', async (_case, patch) => {
  mockReadings = { ...mockReadings, ...patch };
  const { result } = await renderHook(useDailyCount);
  expect(result.current).toBeNull();
});
