import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteUser, type User } from 'firebase/auth';
import { waitForPendingWrites } from 'firebase/firestore';
import { getDocs, writeBatch } from 'firebase/firestore/lite';

import { devicesCollectionPath, readingsCollectionPath, userDocPath } from '@/lib/firestore-paths';
import { logError } from '@/lib/logger';
import { auth } from '@/services/firebase';

import { deleteAccount, hasPendingAccountDeletion } from './deleteAccount';
import { reauthenticateWithGoogle } from './reauthenticateWithGoogle';

jest.mock('firebase/auth', () => ({ deleteUser: jest.fn() }));
jest.mock('firebase/firestore', () => ({ waitForPendingWrites: jest.fn() }));
jest.mock('firebase/firestore/lite', () => ({
  getFirestore: jest.fn(),
  collection: (_server: unknown, path: string) => path,
  doc: (_server: unknown, path: string) => path,
  query: (path: string, limit: number) => ({ path, limit }),
  limit: (maximum: number) => maximum,
  getDocs: jest.fn(),
  writeBatch: jest.fn(),
}));
jest.mock('@/services/firebase', () => ({ auth: { currentUser: null }, app: {}, firestore: {} }));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
jest.mock('./reauthenticateWithGoogle', () => ({ reauthenticateWithGoogle: jest.fn() }));

const UID = 'conta-de-teste';
const readings = readingsCollectionPath(UID);
const devices = devicesCollectionPath(UID);
const profile = userDocPath(UID);
const device = `${devices}/aparelho`;
const user = { uid: UID } as User;
const mockAuth = auth as { currentUser: User | null };
const mockGetDocs = getDocs as unknown as jest.Mock<Promise<unknown>, [{ path: string; limit: number }]>;
const mockWriteBatch = writeBatch as unknown as jest.Mock<{
  delete: (path: string) => void;
  commit: () => Promise<void>;
}>;
const mockDeleteUser = jest.mocked(deleteUser);
const mockReauthenticate = jest.mocked(reauthenticateWithGoogle);
const mockWaitForPendingWrites = jest.mocked(waitForPendingWrites);

let documents: Set<string>;
let committed: string[][];
let calls: string[];
let failCommit: number;

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  mockAuth.currentUser = user;
  documents = new Set([profile, device, `${readings}/medicao`]);
  committed = [];
  calls = [];
  failCommit = 0;
  mockWaitForPendingWrites.mockImplementation(async () => { calls.push('sync'); });
  mockGetDocs.mockImplementation(async ({ path, limit }) => {
    calls.push(`list:${path}`);
    const refs = [...documents].filter((ref) => ref.startsWith(`${path}/`)).slice(0, limit);
    const docs = refs.map((ref) => ({ ref, data: () => { throw new Error('O fluxo só precisa da referência.'); } }));
    return { docs, empty: docs.length === 0 };
  });
  mockWriteBatch.mockImplementation(() => {
    const paths: string[] = [];
    return {
      delete: (path) => paths.push(path),
      commit: async () => {
        if (committed.length + 1 === failCommit) {
          throw Object.assign(new Error('Texto interno com valores sensíveis'), { code: 'permission-denied' });
        }
        committed.push(paths);
        paths.forEach((path) => documents.delete(path));
        calls.push(`commit:${paths[0]}`);
      },
    };
  });
  mockDeleteUser.mockImplementation(async () => { calls.push('auth'); });
  mockReauthenticate.mockImplementation(async () => { calls.push('google'); });
});

it('confirma mais de 500 medições em lotes, depois aparelhos e perfil, antes do Auth', async () => {
  documents = new Set([profile, device, ...Array.from({ length: 502 }, (_, index) => `${readings}/${index}`)]);

  await expect(deleteAccount(UID)).resolves.toEqual({ status: 'deleted' });

  expect(committed.map((paths) => paths.length)).toEqual([500, 2, 1, 1]);
  expect(committed[2]).toEqual([device]);
  expect(committed[3]).toEqual([profile]);
  expect(calls[0]).toBe('sync');
  expect(calls.slice(-2)).toEqual([`commit:${profile}`, 'auth']);
  expect(documents.size).toBe(0);
  expect(mockDeleteUser).toHaveBeenCalledWith(user);
  await expect(hasPendingAccountDeletion(UID)).resolves.toBe(false);
});

it.each(['unknown', 'unavailable'])('bloqueia offline (%s) com mensagem fixa e sem excluir localmente ou no Auth', async (code) => {
  mockGetDocs.mockRejectedValueOnce({ code, message: 'erro interno do SDK' });

  await expect(deleteAccount(UID)).resolves.toEqual({
    status: 'failed',
    message: 'Sem conexão com a internet. Verifique sua rede e tente novamente.',
    canResume: false,
  });
  expect(mockWriteBatch).not.toHaveBeenCalled();
  expect(mockDeleteUser).not.toHaveBeenCalled();
});

it('para em uma falha parcial de lote e apaga o restante em nova tentativa', async () => {
  documents = new Set([profile, device, ...Array.from({ length: 501 }, (_, index) => `${readings}/${index}`)]);
  failCommit = 2;

  await expect(deleteAccount(UID)).resolves.toMatchObject({ status: 'failed', canResume: false });
  expect(documents).toEqual(new Set([profile, device, `${readings}/500`]));
  expect(mockDeleteUser).not.toHaveBeenCalled();
  expect(logError).toHaveBeenCalledWith(
    'auth.deleteAccount.data',
    new Error('Exclusão dos dados não concluída'),
    { uid: UID },
  );
  expect(jest.mocked(logError).mock.calls[0]?.[1]).toHaveProperty('message', 'Exclusão dos dados não concluída');

  failCommit = 0;
  await expect(deleteAccount(UID)).resolves.toEqual({ status: 'deleted' });
  expect(committed.map((paths) => paths.length)).toEqual([500, 1, 1, 1]);
  expect(documents.size).toBe(0);
});

it('informa que somente os dados foram apagados se o Auth falhar e permite tentar de novo', async () => {
  mockDeleteUser.mockRejectedValueOnce({ code: 'auth/network-request-failed' });

  await expect(deleteAccount(UID)).resolves.toEqual({
    status: 'failed',
    message: 'Seus dados foram apagados, mas sua conta de acesso não foi excluída. Tente novamente.',
    canResume: true,
  });
  expect(documents.size).toBe(0);
  await expect(hasPendingAccountDeletion(UID)).resolves.toBe(true);
  await expect(hasPendingAccountDeletion('outra-conta')).resolves.toBe(false);

  await expect(deleteAccount(UID)).resolves.toEqual({ status: 'deleted' });
  expect(mockDeleteUser).toHaveBeenCalledTimes(2);
  await expect(hasPendingAccountDeletion(UID)).resolves.toBe(false);
});

it('trata login antigo com o fluxo Google e repete a limpeza antes de tentar o Auth', async () => {
  mockDeleteUser.mockRejectedValueOnce({ code: 'auth/requires-recent-login' });

  await expect(deleteAccount(UID)).resolves.toMatchObject({ status: 'requires-recent-login' });
  expect(documents.size).toBe(0);
  expect(mockReauthenticate).not.toHaveBeenCalled();
  documents.add(`${readings}/sincronizada-entre-tentativas`);

  await expect(deleteAccount(UID, true)).resolves.toEqual({ status: 'deleted' });
  expect(mockReauthenticate).toHaveBeenCalledWith(user);
  expect(calls.indexOf('google')).toBeLessThan(calls.indexOf(`commit:${readings}/sincronizada-entre-tentativas`));
  expect(calls.slice(-2)).toEqual([`commit:${profile}`, 'auth']);
  expect(documents.size).toBe(0);
});

it('mantém pendente se o usuário interromper a confirmação do Google', async () => {
  mockDeleteUser.mockRejectedValueOnce({ code: 'auth/requires-recent-login' });
  mockReauthenticate.mockRejectedValueOnce(new Error('Confirmação cancelada.'));

  await expect(deleteAccount(UID)).resolves.toMatchObject({ status: 'requires-recent-login' });
  await expect(deleteAccount(UID, true)).resolves.toEqual({
    status: 'requires-recent-login',
    message: 'Seus dados foram apagados, mas sua conta de acesso não foi excluída. Tente novamente.',
  });
  expect(mockDeleteUser).toHaveBeenCalledTimes(1);
  await expect(hasPendingAccountDeletion(UID)).resolves.toBe(true);
});

it('recusa uma confirmação que pertence a outra sessão', async () => {
  mockAuth.currentUser = { uid: 'outra-conta' } as User;

  await expect(deleteAccount(UID)).resolves.toMatchObject({ status: 'failed' });
  expect(mockGetDocs).not.toHaveBeenCalled();
  expect(mockDeleteUser).not.toHaveBeenCalled();
});

it('compartilha a operação entre confirmações simultâneas da mesma conta', async () => {
  const first = deleteAccount(UID);
  const second = deleteAccount(UID);

  expect(second).toBe(first);
  await expect(first).resolves.toEqual({ status: 'deleted' });
  expect(mockDeleteUser).toHaveBeenCalledTimes(1);
});

it('continua a remoção no servidor quando o armazenamento local está indisponível', async () => {
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('Armazenamento local indisponível'));

  await expect(deleteAccount(UID)).resolves.toEqual({ status: 'deleted' });
  expect(documents.size).toBe(0);
  expect(mockDeleteUser).toHaveBeenCalledTimes(1);
});
