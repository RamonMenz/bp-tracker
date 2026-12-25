import { act, renderHook } from '@testing-library/react-native';

import { checkUnsentOnSignOut } from '@/features/readings/readings.repo';

import { useSignOut } from './useSignOut';

const mockSignOut = jest.fn<Promise<void>, []>();
jest.mock('./useSession', () => ({ useSession: () => ({ user: { uid: 'conta-sintetica' }, signOut: mockSignOut, isLoading: false }) }));
jest.mock('@/features/readings/readings.repo', () => ({ checkUnsentOnSignOut: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
  mockSignOut.mockResolvedValue(undefined);
});

test('sem medição pendente, sai direto', async () => {
  jest.mocked(checkUnsentOnSignOut).mockResolvedValue('none');
  const { result } = await renderHook(useSignOut);
  await act(() => result.current.requestSignOut());
  expect(checkUnsentOnSignOut).toHaveBeenCalledWith('conta-sintetica');
  expect(result.current.dialog).toBeNull();
  expect(mockSignOut).toHaveBeenCalledTimes(1);
});

test('com medição pendente, avisa antes: cancelar fica no app e confirmar sai', async () => {
  jest.mocked(checkUnsentOnSignOut).mockResolvedValue('lost');
  const { result } = await renderHook(useSignOut);
  await act(() => result.current.requestSignOut());
  expect(mockSignOut).not.toHaveBeenCalled();
  expect(result.current.dialog).toMatchObject({ title: 'Há medições não enviadas', confirmLabel: 'Sair mesmo assim', isDestructive: true });

  await act(() => result.current.dialog?.onCancel?.());
  expect(result.current.dialog).toBeNull();
  expect(mockSignOut).not.toHaveBeenCalled();

  await act(() => result.current.requestSignOut());
  await act(async () => { result.current.dialog?.onConfirm(); });
  expect(mockSignOut).toHaveBeenCalledTimes(1);
  expect(result.current.dialog).toBeNull();
});

test('na Web, diz que o não enviado fica no navegador, sem tratar a saída como destrutiva', async () => {
  jest.mocked(checkUnsentOnSignOut).mockResolvedValue('kept');
  const { result } = await renderHook(useSignOut);
  await act(() => result.current.requestSignOut());
  expect(mockSignOut).not.toHaveBeenCalled();
  expect(result.current.dialog).toMatchObject({ isDestructive: false, message: expect.stringContaining('ficam guardadas neste navegador') });
});

test('falha ao sair vira mensagem, limpa na tentativa seguinte', async () => {
  jest.mocked(checkUnsentOnSignOut).mockResolvedValue('none');
  mockSignOut.mockRejectedValueOnce(new Error('Não foi possível sair. Tente novamente.'));
  const { result } = await renderHook(useSignOut);
  await act(() => result.current.requestSignOut());
  expect(result.current.error).toBe('Não foi possível sair. Tente novamente.');
  await act(() => result.current.requestSignOut());
  expect(result.current.error).toBeNull();
});
