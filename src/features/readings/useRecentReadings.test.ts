import { act, renderHook } from '@testing-library/react-native';

import { useSession } from '@/features/auth/useSession';

import { subscribeReadings, type ReadingListItem } from './readings.repo';
import { useReadings, useRecentReadings } from './useReadings';

jest.mock('@/features/auth/useSession', () => ({ useSession: jest.fn() }));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
jest.mock('./readings.repo', () => ({ subscribeReadings: jest.fn() }));

const subscribe = jest.mocked(subscribeReadings);
const loadAll = jest.fn();
const close = jest.fn();
const recent = [{ id: 'recente' }] as ReadingListItem[];

beforeEach(() => {
  jest.clearAllMocks();
  subscribe.mockReturnValue({ close, loadAll });
  const user = { uid: 'alice-synthetic' };
  jest.mocked(useSession).mockReturnValue({ user } as ReturnType<typeof useSession>);
});

test('a tela Registrar pede só o recente; abrir o Histórico traz o resto pela mesma escuta', async () => {
  const home = await renderHook(useRecentReadings);
  expect(subscribe.mock.calls[0][3]).toBe(false);
  await act(() => subscribe.mock.calls[0][1](recent, true, false));
  expect(home.result.current).toMatchObject({ readings: recent, isLoading: false, isLoadingOlder: true });
  expect(loadAll).not.toHaveBeenCalled();

  const history = await renderHook(useReadings);
  expect(history.result.current.readings).toBe(recent);
  await renderHook(useReadings);
  expect(loadAll).toHaveBeenCalledTimes(1);
  expect(subscribe).toHaveBeenCalledTimes(1);
});

test('com o Histórico já aberto, a tela Registrar não pede nada a mais', async () => {
  await renderHook(useReadings);
  await renderHook(useRecentReadings);
  expect(subscribe).toHaveBeenCalledTimes(1);
  expect(subscribe.mock.calls[0][3]).toBe(true);
  expect(loadAll).not.toHaveBeenCalled();
});

test('depois de um erro, a nova tentativa continua trazendo tudo a quem já pedia tudo', async () => {
  await renderHook(useReadings);
  await act(() => subscribe.mock.calls[0][2]({ code: 'unavailable' } as Parameters<Parameters<typeof subscribeReadings>[2]>[0]));
  await renderHook(useRecentReadings);
  expect(subscribe).toHaveBeenCalledTimes(2);
  expect(subscribe.mock.calls[1][3]).toBe(true);
});
