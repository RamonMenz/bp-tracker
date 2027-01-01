import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { useToday } from './useToday';

let changeAppState: (state: AppStateStatus) => void;
const remove = jest.fn();

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 31, 22, 30) });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeAppState = listener as (state: AppStateStatus) => void;
    return { remove } as unknown as ReturnType<typeof AppState.addEventListener>;
  });
});
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); });

it('muda à meia-noite com o app aberto, e continua mudando', async () => {
  const { result, unmount } = await renderHook(useToday);
  const first = result.current;
  expect(first).toEqual(new Date(2026, 11, 31));

  await act(() => jest.advanceTimersByTime(89 * 60_000));
  expect(result.current).toBe(first);
  await act(() => jest.advanceTimersByTime(60_000));
  expect(result.current).toEqual(new Date(2027, 0, 1));
  await act(() => jest.advanceTimersByTime(24 * 60 * 60_000));
  expect(result.current).toEqual(new Date(2027, 0, 2));

  await unmount();
  expect(remove).toHaveBeenCalled();
});

it('ao voltar para o app, muda só se o dia mudou', async () => {
  const { result } = await renderHook(useToday);
  const first = result.current;
  jest.setSystemTime(new Date(2026, 11, 31, 23, 0));
  await act(() => changeAppState('active'));
  expect(result.current).toBe(first);

  jest.setSystemTime(new Date(2027, 0, 3, 7, 0));
  await act(() => changeAppState('active'));
  expect(result.current).toEqual(new Date(2027, 0, 3));
});

it('num computador que dormiu sem avisar a página, muda em até um minuto depois de acordar', async () => {
  const { result } = await renderHook(useToday);
  // Dormindo, os timers param; ao acordar, retomam de onde estavam.
  jest.setSystemTime(new Date(2027, 0, 1, 7, 0));
  await act(() => jest.advanceTimersByTime(60_000));
  expect(result.current).toEqual(new Date(2027, 0, 1));
});
