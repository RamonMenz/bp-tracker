import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import { onIdTokenChanged, signOut, type User, type UserCredential } from 'firebase/auth';
import type { ReactNode } from 'react';

import { historyCopyStorage } from '@/features/readings/history-copy-storage';
import { clearReadingDraftsExcept } from '@/features/readings/reading-draft';
import { clearExportedCsvFiles } from '@/lib/file';
import { auth } from '@/services/firebase';
import { announceLocalClearing, clearLocalDatabase, finishInterruptedClearing, localDatabaseReady, releaseLocalDatabase } from '@/services/firebase/local-database';

import { ensureUserProfile } from './ensureUserProfile';
import { signInWithGoogle } from './signInWithGoogle';
import { SessionProvider, useSession } from './useSession';

jest.mock('@/services/firebase', () => ({ auth: {} }));
jest.mock('@/services/firebase/local-database', () => ({
  announceLocalClearing: jest.fn(),
  clearLocalDatabase: jest.fn().mockResolvedValue(undefined),
  finishInterruptedClearing: jest.fn().mockResolvedValue(undefined),
  localDatabaseReady: jest.fn().mockResolvedValue(undefined),
  releaseLocalDatabase: jest.fn(),
}));
jest.mock('@/features/reminders/localReminders', () => ({ clearLocalRemindersExcept: jest.fn().mockResolvedValue(undefined) }));
jest.mock('@/features/readings/reading-draft', () => ({ clearReadingDraftsExcept: jest.fn() }));
jest.mock('@/lib/file', () => ({ clearExportedCsvFiles: jest.fn().mockResolvedValue(undefined) }));
jest.mock('firebase/auth', () => ({ onIdTokenChanged: jest.fn(), signOut: jest.fn() }));
jest.mock('./ensureUserProfile', () => ({ ensureUserProfile: jest.fn() }));
jest.mock('./signInWithGoogle', () => ({ signInWithGoogle: jest.fn() }));
const alice = { uid: 'alice-synthetic' } as User;
const bob = { uid: 'bob-synthetic' } as User;
let authChanged: (user: User | null) => void;
let pending: Map<string, () => void>;
const wrapper = ({ children }: { children: ReactNode }) => <SessionProvider>{children}</SessionProvider>;
beforeEach(() => {
  jest.clearAllMocks(); pending = new Map();
  Object.defineProperty(auth, 'currentUser', { value: null, configurable: true, writable: true });
  jest.mocked(onIdTokenChanged).mockImplementation((_auth, next) => {
    authChanged = user => {
      Object.defineProperty(auth, 'currentUser', { value: user });
      (next as (user: User | null) => void)(user);
    };
    return jest.fn();
  });
  jest.mocked(ensureUserProfile).mockImplementation(user => new Promise(resolve => { pending.set(user.uid, resolve); }));
});
async function flush() { for (let i = 0; i < 10; i++) await Promise.resolve(); }
test('sincronização de perfil atrasada não ressuscita usuário após logout', async () => {
  const { result } = await renderHook(useSession, { wrapper });
  await act(() => { authChanged(alice); authChanged(null); });
  await act(async () => { pending.get(alice.uid)!(); await flush(); });
  expect(result.current.user).toBeNull(); expect(result.current.isLoading).toBe(false);
});
test('conta anterior some durante troca e perfil atrasado não sobrescreve a conta nova', async () => {
  const { result } = await renderHook(useSession, { wrapper });
  await act(() => { authChanged(alice); });
  await act(async () => { pending.get(alice.uid)!(); await flush(); });
  expect(result.current.user?.uid).toBe(alice.uid);
  await act(() => { authChanged(bob); });
  expect(result.current.user).toBeNull(); expect(result.current.isLoading).toBe(true);
  await act(async () => { pending.get(bob.uid)!(); await flush(); });
  expect(result.current.user?.uid).toBe(bob.uid);
});
test('servidor mudo não prende a abertura do app além de alguns segundos', async () => {
  jest.useFakeTimers();
  try {
    const { result } = await renderHook(useSession, { wrapper });
    await act(() => { authChanged(alice); });
    await act(async () => { jest.advanceTimersByTime(2_900); await flush(); });
    expect(result.current.isLoading).toBe(true);
    await act(async () => { jest.advanceTimersByTime(200); await flush(); });
    expect(result.current).toMatchObject({ isLoading: false, user: alice });
    // A resposta que chega depois não recomeça a sessão.
    const epoch = result.current.sessionEpoch;
    await act(async () => { pending.get(alice.uid)!(); await flush(); });
    expect(result.current.sessionEpoch).toBe(epoch);
  } finally {
    jest.useRealTimers();
  }
});
test('ao abrir, o tempo gasto para conferir a conta guardada conta no prazo; numa entrada nova, não', async () => {
  jest.useFakeTimers();
  try {
    const { result } = await renderHook(useSession, { wrapper });
    await act(async () => { jest.advanceTimersByTime(5_000); authChanged(alice); });
    await act(async () => { jest.advanceTimersByTime(1); await flush(); });
    expect(result.current.user?.uid).toBe(alice.uid);
    await act(() => { authChanged(null); authChanged(bob); });
    await act(async () => { jest.advanceTimersByTime(2_900); await flush(); });
    expect(result.current.isLoading).toBe(true);
  } finally {
    jest.useRealTimers();
  }
});
test('callbacks fora de ordem A→B não restauram A nem executam perfil após desmontar', async () => {
  const { result, unmount } = await renderHook(useSession, { wrapper });
  await act(() => { authChanged(alice); authChanged(bob); });
  await act(async () => { pending.get(bob.uid)!(); await flush(); pending.get(alice.uid)!(); await flush(); });
  expect(result.current.user?.uid).toBe(bob.uid);
  await unmount(); authChanged(alice); expect(ensureUserProfile).toHaveBeenCalledTimes(2);
});
test('logout seguido de login com o mesmo UID invalida o epoch imediatamente e cria outro', async () => {
  const { result } = await renderHook(useSession, { wrapper });
  await act(() => { authChanged(alice); });
  await act(async () => { pending.get(alice.uid)!(); await flush(); });
  const previous = result.current;
  expect(previous.sessionEpoch).not.toBeNull();
  expect(previous.getSessionEpoch()).toBe(previous.sessionEpoch);

  await act(() => {
    authChanged(null);
    authChanged(alice);
    expect(previous.getSessionEpoch()).toBeNull();
  });
  await act(async () => { pending.get(alice.uid)!(); await flush(); });
  expect(result.current.user?.uid).toBe(alice.uid);
  expect(result.current.getSessionEpoch()).toBe(result.current.sessionEpoch);
  expect(result.current.sessionEpoch).not.toBe(previous.sessionEpoch);
});

test('refresh conserva o epoch, enquanto um login que substitui o User do mesmo UID o renova', async () => {
  const { result } = await renderHook(useSession, { wrapper });
  await act(() => authChanged(alice));
  await act(async () => { pending.get(alice.uid)!(); await flush(); });
  const previous = result.current.sessionEpoch;

  await act(() => authChanged(alice));
  expect(result.current.sessionEpoch).toBe(previous);
  expect(ensureUserProfile).toHaveBeenCalledTimes(1);

  await act(() => authChanged({ ...alice }));
  expect(result.current.getSessionEpoch()).toBeNull();
  await act(async () => { pending.get(alice.uid)!(); await flush(); });
  expect(result.current.sessionEpoch).not.toBe(previous);
  expect(result.current.getSessionEpoch()).toBe(result.current.sessionEpoch);
});

test('entrar e sair não acionam o carregamento do app, que desmontaria a tela e a mensagem de erro dela', async () => {
  const { result } = await renderHook(useSession, { wrapper });
  await act(() => { authChanged(null); });
  let fail!: (error: Error) => void;
  const stuck = () => new Promise<never>((_resolve, reject) => { fail = reject; });

  jest.mocked(signInWithGoogle).mockImplementationOnce(stuck);
  let attempt!: Promise<void>;
  await act(async () => { attempt = result.current.signIn(); await flush(); });
  expect(result.current.isLoading).toBe(false);
  await act(async () => { fail(new Error('Login cancelado.')); await expect(attempt).rejects.toThrow('Login cancelado.'); });

  await act(async () => { authChanged(alice); await flush(); pending.get(alice.uid)!(); await flush(); });
  jest.mocked(signOut).mockImplementationOnce(stuck);
  await act(async () => { attempt = result.current.signOut(); await flush(); });
  expect(result.current).toMatchObject({ isLoading: false, user: alice });
  await act(async () => { fail(new Error('falha')); await expect(attempt).rejects.toThrow('Não foi possível sair'); });
});

test('entrar não encerra o carregamento do perfil, que mostraria a tela de login de novo', async () => {
  const { result } = await renderHook(useSession, { wrapper });
  await act(() => { authChanged(null); });
  jest.mocked(signInWithGoogle).mockImplementationOnce(async () => { authChanged(alice); return {} as UserCredential; });
  await act(async () => { await result.current.signIn(); await flush(); });
  expect(result.current).toMatchObject({ isLoading: true, user: null });
  await act(async () => { pending.get(alice.uid)!(); await flush(); });
  expect(result.current).toMatchObject({ isLoading: false, user: alice });
});

test('sair apaga a cópia local da conta; falha ao sair e sessão expirada a preservam', async () => {
  const copy = `@aferi/reading-outbox/${alice.uid}/m1`;
  await AsyncStorage.setItem(copy, '{}');
  const { result } = await renderHook(useSession, { wrapper });
  await act(async () => { authChanged(alice); await flush(); pending.get(alice.uid)!(); await flush(); });

  jest.mocked(signOut).mockRejectedValueOnce(new Error('falha'));
  await act(async () => { await expect(result.current.signOut()).rejects.toThrow('Não foi possível sair'); });
  await act(async () => { authChanged(null); await flush(); });
  expect(await AsyncStorage.getItem(copy)).toBe('{}');

  await act(async () => { authChanged(alice); await flush(); pending.get(alice.uid)!(); await flush(); });
  await act(async () => { await result.current.signOut(); });
  expect(await AsyncStorage.getItem(copy)).toBeNull();
});

test('a entrada de outra conta apaga a cópia deixada pela anterior', async () => {
  await AsyncStorage.setItem(`@aferi/reading-outbox/${alice.uid}/m1`, '{}');
  await AsyncStorage.setItem(`@aferi/reading-outbox/${bob.uid}/m2`, '{}');
  await renderHook(useSession, { wrapper });
  await act(async () => { authChanged(bob); await flush(); });
  expect((await AsyncStorage.getAllKeys()).filter(key => key.includes('outbox'))).toEqual([`@aferi/reading-outbox/${bob.uid}/m2`]);
  await AsyncStorage.clear();
});

test('a cópia do Histórico sai com a conta e quando outra entra; a sessão expirada a preserva', async () => {
  const disk = historyCopyStorage!;
  await disk.write(alice.uid, 'medicoes');
  const { result } = await renderHook(useSession, { wrapper });
  await act(async () => { authChanged(alice); await flush(); pending.get(alice.uid)!(); await flush(); });
  await act(async () => { authChanged(null); await flush(); });
  expect(await disk.owners()).toEqual([alice.uid]);

  await act(async () => { authChanged(bob); await flush(); });
  expect(await disk.owners()).toEqual([]);

  await act(async () => { authChanged(alice); await flush(); pending.get(alice.uid)!(); await flush(); });
  await disk.write(alice.uid, 'medicoes');
  await act(async () => { await result.current.signOut(); });
  expect(await disk.owners()).toEqual([]);
});

test('a cópia do navegador só é apagada por quem pede para sair, e uma falha nisso não impede nada', async () => {
  const { result } = await renderHook(useSession, { wrapper });
  // Abrir sem ninguém só termina o que uma saída interrompida deixou.
  jest.mocked(finishInterruptedClearing).mockRejectedValueOnce(new Error('bloqueado'));
  await act(async () => { authChanged(null); await flush(); });
  expect(finishInterruptedClearing).toHaveBeenCalledTimes(1);
  expect(result.current.isLoading).toBe(false);
  expect(releaseLocalDatabase).not.toHaveBeenCalled();
  await act(async () => { authChanged(alice); await flush(); pending.get(alice.uid)!(); await flush(); });

  // Sessão expirada ou encerrada em outra aba: só solta o banco.
  await act(async () => { authChanged(null); await flush(); });
  expect(releaseLocalDatabase).toHaveBeenCalledTimes(1);
  expect(finishInterruptedClearing).toHaveBeenCalledTimes(1);
  expect(clearLocalDatabase).not.toHaveBeenCalled();
  expect(announceLocalClearing).not.toHaveBeenCalled();

  await act(async () => { authChanged(alice); await flush(); pending.get(alice.uid)!(); await flush(); });
  jest.mocked(signOut).mockImplementationOnce(async () => {
    // Antes de a sessão acabar: a página pode fechar logo depois.
    expect(announceLocalClearing).toHaveBeenCalledTimes(1);
  });
  jest.mocked(clearLocalDatabase).mockRejectedValueOnce(new Error('bloqueado'));
  await act(async () => { await result.current.signOut(); });
  expect(clearLocalDatabase).toHaveBeenCalledTimes(1);
});
test('quem entra durante a limpeza do navegador só usa o banco depois dela', async () => {
  let finish = () => undefined as void;
  jest.mocked(localDatabaseReady).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  await renderHook(useSession, { wrapper });
  await act(async () => { authChanged(alice); await flush(); });
  expect(ensureUserProfile).not.toHaveBeenCalled();
  await act(async () => { finish(); await flush(); });
  expect(ensureUserProfile).toHaveBeenCalledWith(alice);
});
test('o que foi digitado e não salvo só fica para a mesma conta', async () => {
  await renderHook(useSession, { wrapper });
  await act(async () => { authChanged(alice); authChanged(null); authChanged(bob); await flush(); });
  expect(jest.mocked(clearReadingDraftsExcept).mock.calls).toEqual([[alice.uid], [null], [bob.uid]]);
});
test('abrir e sair apagam os CSVs exportados; renovar o token não', async () => {
  await renderHook(useSession, { wrapper });
  await act(async () => { authChanged(alice); await flush(); });
  await act(async () => { authChanged(alice); await flush(); });
  expect(clearExportedCsvFiles).toHaveBeenCalledTimes(1);
  await act(async () => { authChanged(null); await flush(); });
  expect(clearExportedCsvFiles).toHaveBeenCalledTimes(2);
});
