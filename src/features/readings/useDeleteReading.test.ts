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
  expect([...result.current.deletingIds]).toEqual(['medicao-1']);

  await act(async () => { confirm(); await deleted; });
  await expect(deleted).resolves.toBe(true);
  expect(result.current).toMatchObject({ deletingIds: new Set(), error: null });
});

test('falha aparece para o usuário e some na tentativa seguinte', async () => {
  mockDelete.mockRejectedValueOnce(new Error('Sem permissão para excluir. Faça login novamente.'));
  const { result } = await renderHook(useDeleteReading);
  await act(async () => { expect(await result.current.deleteReading('medicao-1')).toBe(false); });
  expect(result.current).toMatchObject({ deletingIds: new Set(), error: 'Sem permissão para excluir. Faça login novamente.' });

  mockDelete.mockResolvedValueOnce(undefined);
  await act(async () => { expect(await result.current.deleteReading('medicao-1')).toBe(true); });
  expect(result.current.error).toBeNull();
});

test('sem rede, uma exclusão à espera do servidor não impede as outras', async () => {
  mockDelete.mockImplementation(() => new Promise<void>(() => undefined));
  const { result } = await renderHook(useDeleteReading);
  await act(() => { void result.current.deleteReading('medicao-1'); });
  await act(() => { void result.current.deleteReading('medicao-2'); });
  // Toque repetido na mesma medição não vira segundo pedido.
  await act(() => { void result.current.deleteReading('medicao-2'); });
  expect(mockDelete.mock.calls.map(([, id]) => id)).toEqual(['medicao-1', 'medicao-2']);
  expect([...result.current.deletingIds]).toEqual(['medicao-1', 'medicao-2']);
});

test('sem sessão, não tenta excluir', async () => {
  mockUser = null;
  const { result } = await renderHook(useDeleteReading);
  await act(async () => { expect(await result.current.deleteReading('medicao-1')).toBe(false); });
  expect(mockDelete).not.toHaveBeenCalled();
  expect(result.current.error).toBe('Sessão expirada. Faça login novamente.');
});
