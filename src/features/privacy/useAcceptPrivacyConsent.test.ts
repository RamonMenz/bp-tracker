import { act, renderHook } from '@testing-library/react-native';

import { writePrivacyConsent } from '@/features/auth/auth.repo';
import { PRIVACY_POLICY_VERSION } from '@/lib/legal';

import { useAcceptPrivacyConsent } from './useAcceptPrivacyConsent';

let mockUser: { uid: string } | null;
jest.mock('@/features/auth/useSession', () => ({ useSession: () => ({ user: mockUser }) }));
jest.mock('@/features/auth/auth.repo', () => ({ writePrivacyConsent: jest.fn() }));
const mockWrite = jest.mocked(writePrivacyConsent);

beforeEach(() => {
  jest.clearAllMocks();
  mockUser = { uid: 'conta-sintetica' };
});

test('grava a versão vigente e fica "salvando" até o servidor confirmar', async () => {
  let confirm!: () => void;
  mockWrite.mockImplementationOnce(() => new Promise<void>((resolve) => { confirm = resolve; }));
  const { result } = await renderHook(useAcceptPrivacyConsent);

  let accepted!: Promise<boolean>;
  await act(() => { accepted = result.current.accept(); });
  expect(mockWrite).toHaveBeenCalledWith('conta-sintetica', PRIVACY_POLICY_VERSION);
  expect(result.current.isSaving).toBe(true);

  await act(async () => { confirm(); await accepted; });
  await expect(accepted).resolves.toBe(true);
  expect(result.current).toMatchObject({ isSaving: false, error: null });
});

test('falha não vale como aceite, e tentar de novo limpa a mensagem', async () => {
  mockWrite.mockRejectedValueOnce(new Error('Sem conexão com a internet. Verifique sua rede e tente novamente.'));
  const { result } = await renderHook(useAcceptPrivacyConsent);
  await act(async () => { expect(await result.current.accept()).toBe(false); });
  expect(result.current).toMatchObject({ isSaving: false, error: 'Sem conexão com a internet. Verifique sua rede e tente novamente.' });

  mockWrite.mockResolvedValueOnce(undefined);
  await act(async () => { expect(await result.current.accept()).toBe(true); });
  expect(result.current.error).toBeNull();
});

test('sem sessão, não registra aceite de ninguém', async () => {
  mockUser = null;
  const { result } = await renderHook(useAcceptPrivacyConsent);
  await act(async () => { expect(await result.current.accept()).toBe(false); });
  expect(mockWrite).not.toHaveBeenCalled();
  expect(result.current.error).toBe('Sessão expirada. Faça login novamente.');
});

test('sem resposta do servidor, avisa em vez de só girar, e o aviso some quando ele confirma', async () => {
  jest.useFakeTimers();
  try {
    let confirm!: () => void;
    mockWrite.mockImplementationOnce(() => new Promise<void>((resolve) => { confirm = resolve; }));
    const { result } = await renderHook(useAcceptPrivacyConsent);
    let accepted!: Promise<boolean>;
    await act(() => { accepted = result.current.accept(); });
    await act(() => { jest.advanceTimersByTime(9_000); });
    expect(result.current.error).toBeNull();

    await act(() => { jest.advanceTimersByTime(2_000); });
    expect(result.current).toMatchObject({ isSaving: true, error: expect.stringContaining('servidor ainda não respondeu') });

    await act(async () => { confirm(); await accepted; });
    expect(result.current).toMatchObject({ isSaving: false, error: null });
  } finally {
    jest.useRealTimers();
  }
});
