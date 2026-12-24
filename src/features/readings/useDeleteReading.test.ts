import { act, renderHook } from '@testing-library/react-native';

import { deleteReading } from './readings.repo';
import { useDeleteReading } from './useDeleteReading';

let mockUser: { uid: string } | null;
jest.mock('@/features/auth/useSession', () => ({ useSession: () => ({ user: mockUser }) }));
jest.mock('./readings.repo', () => ({ deleteReading: jest.fn() }));
const mockDelete = jest.mocked(deleteReading);

beforeEach(() => {
  jest.clearAllMocks();
  mockUser = { uid: 'conta-sintetica' };
});

test('exclui a medição da conta atual e fica "excluindo" até a confirmação', async () => {
  let confirm!: () => void;
  mockDelete.mockImplementationOnce(() => new Promise<void>((resolve) => { confirm = resolve; }));
  const { result } = await renderHook(useDeleteReading);

  let deleted!: Promise<boolean>;
  await act(() => { deleted = result.current.deleteReading('medicao-1'); });
  expect(mockDelete).toHaveBeenCalledWith('conta-sintetica', 'medicao-1');
  expect(result.current.isDeleting).toBe(true);

  await act(async () => { confirm(); await deleted; });
  await expect(deleted).resolves.toBe(true);
  expect(result.current).toMatchObject({ isDeleting: false, error: null });
});

test('falha aparece para o usuário e some na tentativa seguinte', async () => {
  mockDelete.mockRejectedValueOnce(new Error('Sem permissão para excluir. Faça login novamente.'));
  const { result } = await renderHook(useDeleteReading);
  await act(async () => { expect(await result.current.deleteReading('medicao-1')).toBe(false); });
  expect(result.current).toMatchObject({ isDeleting: false, error: 'Sem permissão para excluir. Faça login novamente.' });

  mockDelete.mockResolvedValueOnce(undefined);
  await act(async () => { expect(await result.current.deleteReading('medicao-1')).toBe(true); });
  expect(result.current.error).toBeNull();
});

test('sem sessão, não tenta excluir', async () => {
  mockUser = null;
  const { result } = await renderHook(useDeleteReading);
  await act(async () => { expect(await result.current.deleteReading('medicao-1')).toBe(false); });
  expect(mockDelete).not.toHaveBeenCalled();
  expect(result.current.error).toBe('Sessão expirada. Faça login novamente.');
});
