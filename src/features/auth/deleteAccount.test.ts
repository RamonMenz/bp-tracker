import AsyncStorage from '@react-native-async-storage/async-storage';
import { waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { deleteUser, type User } from 'firebase/auth';
import { getDocs, setDoc, writeBatch } from 'firebase/firestore/lite';

import { historyCopyStorage } from '@/features/readings/history-copy-storage';
import { syncLocalReminders } from '@/features/reminders/localReminders';
import { accountDeletionDocPath, devicesCollectionPath, readingsCollectionPath, userDocPath } from '@/lib/firestore-paths';
import { logError } from '@/lib/logger';
import { auth } from '@/services/firebase';
import { announceLocalClearing, clearLocalDatabase } from '@/services/firebase/local-database';

import { accountDeletionExists, userProfileExists, writeUserProfile } from './auth.repo';
import { deleteAccount, finishDeletionDoneElsewhere, hasPendingAccountDeletion } from './deleteAccount';
import { ensureUserProfile } from './ensureUserProfile';
import { reauthenticateWithGoogle } from './reauthenticateWithGoogle';

jest.mock('firebase/auth', () => ({ deleteUser: jest.fn() }));
jest.mock('expo-notifications', () => ({
  getAllScheduledNotificationsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  PermissionStatus: { GRANTED: 'granted' },
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
}));
jest.mock('@/features/reminders/localReminders', () => jest.requireActual('@/features/reminders/localReminders.native'));
jest.mock('firebase/firestore/lite', () => ({
  getFirestore: jest.fn(),
  collection: (_server: unknown, path: string) => path,
  doc: (_server: unknown, path: string) => path,
  query: (path: string, limit: number) => ({ path, limit }),
  limit: (maximum: number) => maximum,
  getDocs: jest.fn(),
  setDoc: jest.fn(),
  writeBatch: jest.fn(),
}));
jest.mock('@/services/firebase', () => ({ auth: { currentUser: null }, app: {}, firestore: {} }));
jest.mock('@/services/firebase/local-database', () => ({
  announceLocalClearing: jest.fn(),
  clearLocalDatabase: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
jest.mock('./reauthenticateWithGoogle', () => ({ reauthenticateWithGoogle: jest.fn() }));
// O Jest CommonJS troca só o import() pelo require do repositório real.
jest.mock('./loadAccountDeletionRepository', () => ({
  loadAccountDeletionRepository: async () => jest.requireActual('./delete-account.repo'),
}));
jest.mock('./auth.repo', () => ({
  accountDeletionExists: jest.fn(), userProfileExists: jest.fn(), writeUserProfile: jest.fn(),
}));

const UID = 'conta-de-teste';
const readings = readingsCollectionPath(UID);
const devices = devicesCollectionPath(UID);
const profile = userDocPath(UID);
const device = `${devices}/aparelho`;
const marker = accountDeletionDocPath(UID);
const user = { uid: UID } as User;
const mockAuth = auth as { currentUser: User | null };
const mockGetDocs = getDocs as unknown as jest.Mock<Promise<unknown>, [{ path: string; limit: number }]>;
const mockWriteBatch = writeBatch as unknown as jest.Mock<{
  delete: (path: string) => void;
  commit: () => Promise<void>;
}>;
const mockDeleteUser = jest.mocked(deleteUser);
const mockReauthenticate = jest.mocked(reauthenticateWithGoogle);

let documents: Set<string>;
let committed: string[][];
let calls: string[];
let failCommit: number;
let scheduled: Set<string>;
let deletionMarkers: Set<string>;

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  mockAuth.currentUser = user;
  documents = new Set([profile, device, `${readings}/medicao`]);
  committed = [];
  calls = [];
  failCommit = 0;
  deletionMarkers = new Set();
  scheduled = new Set(['reminder-08:00', 'reminder-14:00', 'outra-notificacao']);
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockImplementation(async () => (
    [...scheduled].map((identifier) => ({ identifier }) as Notifications.NotificationRequest)
  ));
  jest.mocked(Notifications.cancelScheduledNotificationAsync).mockImplementation(async (identifier) => {
    scheduled.delete(identifier);
  });
  jest.mocked(userProfileExists).mockImplementation(async () => documents.has(profile));
  jest.mocked(writeUserProfile).mockImplementation(async () => { documents.add(profile); });
  jest.mocked(accountDeletionExists).mockImplementation(async (uid) => deletionMarkers.has(accountDeletionDocPath(uid)));
  const mockSetDoc = setDoc as unknown as jest.Mock<Promise<void>, [string, Record<string, unknown>]>;
  mockSetDoc.mockImplementation(async (path, data) => {
    expect(data).toEqual({});
    calls.push(`mark:${path}`);
    deletionMarkers.add(path);
  });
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
  expect(calls[0]).toBe(`mark:${marker}`);
  expect(calls.slice(-2)).toEqual([`commit:${profile}`, 'auth']);
  expect(documents.size).toBe(0);
  expect(mockDeleteUser).toHaveBeenCalledWith(user);
  expect(deletionMarkers).toEqual(new Set([marker]));
});

it.each(['unknown', 'unavailable'])('bloqueia offline (%s) com mensagem fixa e sem excluir localmente ou no Auth', async (code) => {
  jest.mocked(setDoc).mockRejectedValueOnce({ code, message: 'erro interno do SDK' });

  await expect(deleteAccount(UID)).resolves.toEqual({
    status: 'failed',
    message: 'Sem conexão com a internet. Verifique sua rede e tente novamente.',
    canResume: false,
  });
  expect(mockWriteBatch).not.toHaveBeenCalled();
  expect(mockGetDocs).not.toHaveBeenCalled();
  expect(mockDeleteUser).not.toHaveBeenCalled();
});

it('espera o bloqueio chegar ao servidor antes de listar qualquer dado', async () => {
  let confirmMarker: (() => void) | undefined;
  jest.mocked(setDoc).mockImplementationOnce(() => new Promise<void>((resolve) => { confirmMarker = resolve; }));

  const deletion = deleteAccount(UID);
  await waitFor(() => expect(confirmMarker).toBeDefined());
  expect(mockGetDocs).not.toHaveBeenCalled();
  expect(mockDeleteUser).not.toHaveBeenCalled();
  confirmMarker?.();
  await expect(deletion).resolves.toEqual({ status: 'deleted' });
});

it.each([1, 2, 3, 4])('para se o lote %i falhar e apaga o restante em nova tentativa', async (failingBatch) => {
  documents = new Set([profile, device, ...Array.from({ length: 501 }, (_, index) => `${readings}/${index}`)]);
  const expectedAfterFailure = [
    new Set(documents),
    new Set([profile, device, `${readings}/500`]),
    new Set([profile, device]),
    new Set([profile]),
  ];
  failCommit = failingBatch;

  await expect(deleteAccount(UID)).resolves.toMatchObject({ status: 'failed', canResume: true });
  expect(documents).toEqual(expectedAfterFailure[failingBatch - 1]);
  await expect(hasPendingAccountDeletion(UID)).resolves.toBe(true);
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
    message: 'Seus dados foram apagados do servidor. Não foi possível confirmar a exclusão da conta de acesso. Tente novamente.',
    canResume: true,
  });
  expect(documents.size).toBe(0);
  await expect(hasPendingAccountDeletion(UID)).resolves.toBe(true);
  await expect(hasPendingAccountDeletion('outra-conta')).resolves.toBe(false);

  await expect(deleteAccount(UID)).resolves.toEqual({ status: 'deleted' });
  expect(mockDeleteUser).toHaveBeenCalledTimes(2);
  expect(deletionMarkers).toEqual(new Set([marker]));
});

it('trata login antigo com o fluxo Google e repete a limpeza antes de tentar o Auth', async () => {
  mockDeleteUser.mockRejectedValueOnce({ code: 'auth/requires-recent-login' });

  await expect(deleteAccount(UID)).resolves.toMatchObject({ status: 'requires-recent-login' });
  expect(documents.size).toBe(0);
  expect(mockReauthenticate).not.toHaveBeenCalled();

  await expect(deleteAccount(UID, true)).resolves.toEqual({ status: 'deleted' });
  expect(mockReauthenticate).toHaveBeenCalledWith(user);
  expect(calls.indexOf('google')).toBeLessThan(calls.lastIndexOf(`mark:${marker}`));
  expect(calls.slice(-2)).toEqual([`commit:${profile}`, 'auth']);
  expect(documents.size).toBe(0);
});

it('mantém pendente se o usuário interromper a confirmação do Google', async () => {
  mockDeleteUser.mockRejectedValueOnce({ code: 'auth/requires-recent-login' });
  mockReauthenticate.mockRejectedValueOnce(new Error('Confirmação cancelada.'));

  await expect(deleteAccount(UID)).resolves.toMatchObject({ status: 'requires-recent-login' });
  await expect(deleteAccount(UID, true)).resolves.toEqual({
    status: 'requires-recent-login',
    message: 'A confirmação com o Google não foi concluída. Tente novamente.',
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
  jest.mocked(AsyncStorage.removeItem)
    .mockRejectedValueOnce(new Error('Armazenamento local indisponível'))
    .mockRejectedValueOnce(new Error('Armazenamento local indisponível'));

  await expect(deleteAccount(UID)).resolves.toEqual({ status: 'deleted' });
  expect(documents.size).toBe(0);
  expect(mockDeleteUser).toHaveBeenCalledTimes(1);
});

it('recupera uma exclusão que a versão anterior guardou apenas no aparelho', async () => {
  await AsyncStorage.setItem(`@aferi/pending-account-deletion/${UID}`, 'true');
  await expect(hasPendingAccountDeletion(UID)).resolves.toBe(true);

  await expect(deleteAccount(UID)).resolves.toEqual({ status: 'deleted' });
  await expect(AsyncStorage.getItem(`@aferi/pending-account-deletion/${UID}`)).resolves.toBeNull();
});

it('cancela lembretes locais do Android antes do Auth, preservando outras notificações', async () => {
  mockDeleteUser.mockImplementationOnce(async () => {
    expect(scheduled).toEqual(new Set(['outra-notificacao']));
  });

  await expect(deleteAccount(UID)).resolves.toEqual({ status: 'deleted' });
  expect(scheduled).toEqual(new Set(['outra-notificacao']));
});

it('apaga as medições guardadas só no aparelho antes do Auth e fica recuperável se não conseguir', async () => {
  const pending = `@aferi/reading-outbox/${UID}/medicao-pendente`;
  await AsyncStorage.setItem(pending, '{}');
  jest.mocked(AsyncStorage.removeItem).mockRejectedValueOnce(new Error('SENTINELA'));

  await expect(deleteAccount(UID)).resolves.toMatchObject({ status: 'failed', canResume: true });
  expect(mockDeleteUser).not.toHaveBeenCalled();

  await expect(deleteAccount(UID)).resolves.toEqual({ status: 'deleted' });
  await expect(AsyncStorage.getItem(pending)).resolves.toBeNull();
});

it('apaga a cópia do Histórico antes do Auth e fica recuperável se não conseguir', async () => {
  if (historyCopyStorage === null) throw new Error('esperava o armazenamento do Android');
  await historyCopyStorage.write(UID, 'medicoes');
  const removal = jest.spyOn(historyCopyStorage, 'remove').mockRejectedValueOnce(new Error('SENTINELA'));

  await expect(deleteAccount(UID)).resolves.toMatchObject({ status: 'failed', canResume: true });
  expect(mockDeleteUser).not.toHaveBeenCalled();

  await expect(deleteAccount(UID)).resolves.toEqual({ status: 'deleted' });
  await expect(historyCopyStorage.read(UID)).resolves.toBeNull();
  removal.mockRestore();
});

it('apaga a cópia do navegador depois do Auth, e uma falha nisso não desfaz a exclusão', async () => {
  jest.mocked(announceLocalClearing).mockImplementationOnce(() => {
    // Antes: se a página fechar logo depois, a próxima abertura sabe que falta apagar.
    expect(mockDeleteUser).not.toHaveBeenCalled();
  });
  jest.mocked(clearLocalDatabase).mockImplementationOnce(async () => {
    expect(announceLocalClearing).toHaveBeenCalled();
    expect(mockDeleteUser).toHaveBeenCalled();
    throw new Error('bloqueado');
  });
  await expect(deleteAccount(UID)).resolves.toEqual({ status: 'deleted' });
  expect(clearLocalDatabase).toHaveBeenCalledWith(UID);
});

it('mantém a conta recuperável se o Android não confirma o cancelamento local', async () => {
  jest.mocked(Notifications.cancelScheduledNotificationAsync).mockRejectedValueOnce(new Error('Falha sintética'));

  await expect(deleteAccount(UID)).resolves.toEqual({
    status: 'failed',
    message: 'Seus dados foram apagados do servidor. Não foi possível cancelar os lembretes deste aparelho. Tente novamente.',
    canResume: true,
  });
  expect(mockDeleteUser).not.toHaveBeenCalled();
  await expect(deleteAccount(UID)).resolves.toEqual({ status: 'deleted' });
  expect(scheduled).toEqual(new Set(['outra-notificacao']));
});

it('cancela também o lembrete cujo agendamento local já estava em andamento', async () => {
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValueOnce({
    status: Notifications.PermissionStatus.GRANTED,
    granted: true,
    canAskAgain: true,
    expires: 'never',
  });
  let finishScheduling: (() => void) | undefined;
  jest.mocked(Notifications.scheduleNotificationAsync).mockImplementationOnce(({ identifier }) => (
    new Promise((resolve) => {
      if (identifier === undefined) throw new Error('Identificador de lembrete ausente');
      finishScheduling = () => {
        scheduled.add(identifier);
        resolve(identifier);
      };
    })
  ));
  const scheduling = syncLocalReminders(UID, [{ key: '09:00', isFollowUp: false, hour: 9, minute: 0 }]);
  await waitFor(() => expect(finishScheduling).toBeDefined());

  const deletion = deleteAccount(UID);
  try {
    await waitFor(() => expect(documents.has(profile)).toBe(false));
    expect(mockDeleteUser).not.toHaveBeenCalled();
  } finally {
    finishScheduling?.();
    await scheduling;
    await deletion;
  }
  await expect(deletion).resolves.toEqual({ status: 'deleted' });
  expect(scheduled).toEqual(new Set(['outra-notificacao']));
});

it('não recria o perfil depois do lote do perfil, mesmo com outro objeto User e armazenamento indisponível', async () => {
  const storage = jest.mocked(AsyncStorage.getItem);
  const read = storage.getMockImplementation();
  storage.mockRejectedValue(new Error('Armazenamento local indisponível'));
  mockDeleteUser.mockImplementationOnce(async () => {
    mockAuth.currentUser = { ...user };
    await ensureUserProfile(mockAuth.currentUser);
    throw { code: 'auth/requires-recent-login' };
  });

  try {
    await expect(deleteAccount(UID)).resolves.toMatchObject({ status: 'requires-recent-login' });
    expect(documents.has(profile)).toBe(false);
    expect(writeUserProfile).not.toHaveBeenCalled();
    await expect(hasPendingAccountDeletion(UID)).resolves.toBe(true);
  } finally {
    if (read) storage.mockImplementation(read);
    else storage.mockReset();
  }
});

it('para antes do próximo lote se a sessão for trocada durante a listagem', async () => {
  const otherUser = { uid: 'outra-conta' } as User;
  mockGetDocs.mockImplementationOnce(async () => {
    mockAuth.currentUser = otherUser;
    return { docs: [{ ref: `${readings}/medicao` }], empty: false };
  });

  await expect(deleteAccount(UID)).resolves.toMatchObject({ status: 'failed' });
  expect(documents).toEqual(new Set([profile, device, `${readings}/medicao`]));
  expect(mockDeleteUser).not.toHaveBeenCalled();
});

it('pede novo login se a sessão expirar depois de confirmar a limpeza', async () => {
  mockDeleteUser.mockRejectedValueOnce({ code: 'auth/user-token-expired' });

  await expect(deleteAccount(UID)).resolves.toMatchObject({
    status: 'failed', message: 'Sessão expirada. Faça login novamente.', canResume: true,
  });
  await expect(hasPendingAccountDeletion(UID)).resolves.toBe(true);
});

describe('exclusão concluída em outro aparelho', () => {
  const signedIn = (reload: () => Promise<void>) => { mockAuth.currentUser = { uid: UID, reload } as unknown as User; };
  const outbox = `@aferi/reading-outbox/${UID}/m1`;
  beforeEach(async () => { await AsyncStorage.setItem(outbox, '{}'); });

  test('a conta de acesso não existe mais: apaga o que ficou neste aparelho', async () => {
    await historyCopyStorage!.write(UID, 'medicoes');
    signedIn(async () => {
      mockAuth.currentUser = null;
      throw Object.assign(new Error('SENTINELA'), { code: 'auth/user-token-expired' });
    });

    expect(await finishDeletionDoneElsewhere(UID)).toBe(true);
    expect(await AsyncStorage.getItem(outbox)).toBeNull();
    expect(await historyCopyStorage!.owners()).toEqual([]);
    expect(clearLocalDatabase).toHaveBeenCalledWith(UID);
    expect(mockDeleteUser).not.toHaveBeenCalled();
  });

  test.each([
    ['a conta ainda existe', async () => undefined],
    ['sem internet', async () => { throw { code: 'auth/network-request-failed' }; }],
  ])('%s: nada é apagado', async (_name, reload) => {
    signedIn(reload);
    expect(await finishDeletionDoneElsewhere(UID)).toBe(false);
    expect(await AsyncStorage.getItem(outbox)).toBe('{}');
    expect(clearLocalDatabase).not.toHaveBeenCalled();
  });

  test('uma falha ao limpar não impede o resto', async () => {
    signedIn(async () => { throw { code: 'auth/user-token-expired' }; });
    jest.mocked(clearLocalDatabase).mockRejectedValueOnce(new Error('bloqueado'));
    expect(await finishDeletionDoneElsewhere(UID)).toBe(true);
    expect(await AsyncStorage.getItem(outbox)).toBeNull();
  });
});
