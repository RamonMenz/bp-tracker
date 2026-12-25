import { renderHook } from '@testing-library/react-native';
import { BackHandler, Platform } from 'react-native';

import { useReturnToHistory } from './useReturnToHistory';

const mockRouter = { navigate: jest.fn() };
let mockIsFocused: boolean;
jest.mock('expo-router', () => ({ useIsFocused: () => mockIsFocused, useRouter: () => mockRouter }));

const remove = jest.fn();
let listen: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  mockIsFocused = true;
  listen = jest.spyOn(BackHandler, 'addEventListener').mockReturnValue({ remove });
});
afterEach(() => jest.restoreAllMocks());

it('o Voltar do Android leva ao Histórico só enquanto a edição está na tela', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const { rerender } = await renderHook(useReturnToHistory);
  const handleBack = listen.mock.calls[0][1] as () => boolean;
  expect(handleBack()).toBe(true);
  expect(mockRouter.navigate).toHaveBeenCalledWith('/(app)/history');

  mockIsFocused = false;
  await rerender(undefined);
  expect(remove).toHaveBeenCalledTimes(1);
  expect(listen).toHaveBeenCalledTimes(1);
});

it('na Web não registra o Voltar do Android', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  const { result } = await renderHook(useReturnToHistory);
  expect(listen).not.toHaveBeenCalled();
  result.current();
  expect(mockRouter.navigate).toHaveBeenCalledWith('/(app)/history');
});
