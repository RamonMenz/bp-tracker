import { onSnapshot, setDoc, type FirestoreError } from 'firebase/firestore';

import { mapReminderSubscribeError, subscribeReminderSettings, writeReminderSettings } from './reminders.repo';

jest.mock('@/services/firebase', () => ({ firestore: {} }));
jest.mock('firebase/firestore', () => ({
  doc: (_db: unknown, path: string) => path, onSnapshot: jest.fn(), setDoc: jest.fn(), serverTimestamp: () => 'SERVER-TIME',
}));

interface FakeSnapshot { data?: Record<string, unknown>; fromCache?: boolean; hasPendingWrites?: boolean }
const onNext = jest.fn();
let emit: (snapshot: FakeSnapshot) => void;

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(onSnapshot).mockImplementation((...args: unknown[]) => {
    const next = args[2] as (snapshot: unknown) => void;
    emit = ({ data, fromCache = false, hasPendingWrites = false }) => next({
      exists: () => data !== undefined, data: () => data, metadata: { fromCache, hasPendingWrites },
    });
    return jest.fn();
  });
  subscribeReminderSettings('alice', onNext, jest.fn());
});

test('entrega só horários HH:mm válidos e só aceita `true` como lembrete ligado', () => {
  emit({ data: { reminderTimes: ['08:00', '23:59', '24:00', '8:00', '12:60', 14, null, '08:00\n'], notificationsEnabled: true } });
  expect(onNext).toHaveBeenLastCalledWith({ reminderTimes: ['08:00', '23:59'], notificationsEnabled: true });
  emit({ data: { reminderTimes: '08:00', notificationsEnabled: 'true' } });
  expect(onNext).toHaveBeenLastCalledWith({ reminderTimes: [], notificationsEnabled: false });
});

test('escrita ainda não confirmada e ausência de cache sem rede não mexem nos alarmes', () => {
  emit({ data: { reminderTimes: ['09:00'], notificationsEnabled: true }, hasPendingWrites: true });
  emit({ fromCache: true });
  expect(onNext).not.toHaveBeenCalled();
  // Já o servidor dizendo que o perfil não existe é informação: não há horários.
  emit({});
  expect(onNext).toHaveBeenCalledWith({ reminderTimes: [], notificationsEnabled: false });
});

test('perfil em cache continua valendo sem rede', () => {
  emit({ data: { reminderTimes: ['20:00'], notificationsEnabled: true }, fromCache: true });
  expect(onNext).toHaveBeenCalledWith({ reminderTimes: ['20:00'], notificationsEnabled: true });
});

test('grava com merge, sem tocar no resto do perfil', async () => {
  jest.mocked(setDoc).mockResolvedValueOnce(undefined);
  await writeReminderSettings('alice', { reminderTimes: ['08:00'], notificationsEnabled: true });
  expect(setDoc).toHaveBeenCalledWith('users/alice',
    { reminderTimes: ['08:00'], notificationsEnabled: true, updatedAt: 'SERVER-TIME' }, { merge: true });
});

const NETWORK = 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
test.each([
  ['permission-denied', 'Sem permissão para salvar. Faça login novamente.', 'Sem permissão para carregar suas preferências. Faça login novamente.'],
  ['unavailable', NETWORK, NETWORK],
  ['internal', 'Não foi possível salvar suas preferências. Tente novamente.', 'Não foi possível carregar suas preferências. Tente novamente.'],
])('erro %s vira mensagem amigável ao salvar e ao carregar', async (code, onWrite, onRead) => {
  jest.mocked(setDoc).mockRejectedValueOnce(Object.assign(new Error('SENTINELA'), { code }));
  await expect(writeReminderSettings('alice', { reminderTimes: [], notificationsEnabled: false })).rejects.toThrow(onWrite);
  expect(mapReminderSubscribeError({ code } as FirestoreError)).toBe(onRead);
});
