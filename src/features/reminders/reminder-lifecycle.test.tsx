import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { deleteUser, onIdTokenChanged, signOut, type User } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { deleteAccount } from '@/features/auth/deleteAccount';
import { ensureUserProfile } from '@/features/auth/ensureUserProfile';
import { SessionProvider, useSession } from '@/features/auth/useSession';
import { auth } from '@/services/firebase';

import { subscribeReminderSettings, writeReminderSettings, type ReminderSettings } from './reminders.repo';
import { ReminderSettingsProvider, useReminderSettings } from './useReminderSettings';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3, NONE: 0 },
  SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly' },
  cancelScheduledNotificationAsync: jest.fn(),
  dismissNotificationAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
  getDevicePushTokenAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  getPresentedNotificationsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  setNotificationCategoryAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
}));
jest.mock('firebase/auth', () => ({ deleteUser: jest.fn(), onIdTokenChanged: jest.fn(), signOut: jest.fn() }));
jest.mock('@/services/firebase', () => ({ auth: {} }));
jest.mock('@/features/auth/ensureUserProfile', () => ({ ensureUserProfile: jest.fn() }));
jest.mock('@/features/auth/signInWithGoogle', () => ({ signInWithGoogle: jest.fn() }));
jest.mock('@/features/auth/reauthenticateWithGoogle', () => ({ reauthenticateWithGoogle: jest.fn() }));
jest.mock('@/features/auth/loadAccountDeletionRepository', () => ({
  loadAccountDeletionRepository: async () => ({
    markAccountForDeletion: jest.fn(),
    deleteAccountCollections: jest.fn(),
    deleteAccountProfile: jest.fn(),
  }),
}));
// Coberta em reading-outbox.test.ts; o resetAllMocks abaixo também zeraria o AsyncStorage simulado.
jest.mock('@/features/readings/reading-outbox', () => ({
  clearReadingOutbox: async () => undefined, clearReadingOutboxExcept: async () => undefined,
}));
jest.mock('./reminders.repo', () => ({
  subscribeReminderSettings: jest.fn(),
  writeReminderSettings: jest.fn(),
}));

const ALICE = { uid: 'alice' } as User;
const BOB = { uid: 'bob' } as User;
const granted = { granted: true, canAskAgain: true } as Notifications.NotificationPermissionsStatus;
const undetermined = { granted: false, canAskAgain: true } as Notifications.NotificationPermissionsStatus;

let authChanged: (user: User | null) => void;
let stored: Map<string, Notifications.NotificationRequest>;
let listeners: Map<string, (settings: ReminderSettings) => void>;

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ReminderSettingsProvider>{children}</ReminderSettingsProvider>
    </SessionProvider>
  );
}

function useTestSession() {
  return { ...useSession(), ...useReminderSettings() };
}

async function openSession(user: User) {
  await act(() => authChanged(user));
  await waitFor(() => expect(listeners.has(user.uid)).toBe(true));
}

function setReminderSettings(uid: string, reminderTimes: string[], notificationsEnabled = true) {
  listeners.get(uid)?.({ reminderTimes, notificationsEnabled });
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  stored = new Map();
  listeners = new Map();
  // O resetAllMocks acima também zera o AsyncStorage simulado.
  const files = new Map<string, string>();
  jest.mocked(AsyncStorage.getItem).mockImplementation(async (key) => files.get(key) ?? null);
  jest.mocked(AsyncStorage.setItem).mockImplementation(async (key, value) => { files.set(key, value); });
  jest.mocked(AsyncStorage.removeItem).mockImplementation(async (key) => { files.delete(key); });
  jest.mocked(onIdTokenChanged).mockImplementation((_auth, next) => {
    authChanged = (user) => {
      Object.defineProperty(auth, 'currentUser', { configurable: true, value: user });
      (next as (user: User | null) => void)(user);
    };
    return jest.fn();
  });
  jest.mocked(ensureUserProfile).mockResolvedValue(undefined);
  jest.mocked(subscribeReminderSettings).mockImplementation((uid, onNext) => {
    listeners.set(uid, onNext);
    return () => { listeners.delete(uid); };
  });
  jest.mocked(writeReminderSettings).mockImplementation(async (uid, settings) => {
    setReminderSettings(uid, settings.reminderTimes, settings.notificationsEnabled);
  });
  jest.mocked(signOut).mockImplementation(async () => authChanged(null));
  // deleteUser do Firebase encerra a sessão ao concluir a exclusão do Auth.
  jest.mocked(deleteUser).mockImplementation(async () => authChanged(null));
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(granted);
  jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue(granted);
  jest.mocked(Notifications.getPresentedNotificationsAsync).mockResolvedValue([]);
  jest.mocked(Notifications.setNotificationChannelAsync).mockResolvedValue(null);
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockImplementation(async () => [...stored.values()]);
  jest.mocked(Notifications.cancelScheduledNotificationAsync).mockImplementation(async (identifier) => {
    stored.delete(identifier);
  });
  jest.mocked(Notifications.scheduleNotificationAsync).mockImplementation(async (request) => {
    const identifier = request.identifier!;
    stored.set(identifier, { identifier, content: request.content } as Notifications.NotificationRequest);
    return identifier;
  });
});

afterEach(() => jest.restoreAllMocks());

it('restaura a agenda diária salva ao abrir e reabrir o app, sem duplicar nem pedir permissão', async () => {
  const first = await renderHook(useTestSession, { wrapper: Wrapper });
  await openSession(ALICE);
  await act(() => setReminderSettings(ALICE.uid, ['08:00', '20:15', '08:00', '25:00']));
  await waitFor(() => expect([...stored.keys()]).toEqual(['reminder-08:00', 'reminder-20:15']));
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
    identifier: 'reminder-20:15',
    content: expect.objectContaining({ data: { deeplink: 'bptracker://record', reminderOwner: ALICE.uid } }),
    trigger: { type: 'daily', hour: 20, minute: 15, channelId: 'reminders' },
  });

  await first.unmount();
  jest.mocked(Notifications.scheduleNotificationAsync).mockClear();
  await renderHook(useTestSession, { wrapper: Wrapper });
  await openSession(ALICE);
  expect(stored.size).toBe(2); // Mantém os alarmes enquanto a preferência ainda não chegou.
  await act(() => setReminderSettings(ALICE.uid, ['08:00', '20:15']));
  await waitFor(() => expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2));
  expect(stored.size).toBe(2);
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
});

it('só agenda horários salvos com notificações ativas e pede permissão sem registrar push', async () => {
  const { result } = await renderHook(useTestSession, { wrapper: Wrapper });
  await openSession(ALICE);
  await act(() => setReminderSettings(ALICE.uid, [], false));

  await act(async () => { await result.current.updateReminderTimes(['09:30']); });
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();

  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValueOnce(undetermined);
  await act(async () => { await result.current.toggleNotifications(true, ['09:30']); });
  await waitFor(() => expect(stored.has('reminder-09:30')).toBe(true));
  expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
    'reminders', { name: 'Lembretes de medição', importance: Notifications.AndroidImportance.DEFAULT },
  );
  expect(jest.mocked(Notifications.setNotificationChannelAsync).mock.invocationCallOrder[0])
    .toBeLessThan(jest.mocked(Notifications.requestPermissionsAsync).mock.invocationCallOrder[0]);
  expect(Notifications.getDevicePushTokenAsync).not.toHaveBeenCalled();

  await act(async () => { await result.current.updateReminderTimes(['16:45']); });
  await waitFor(() => expect([...stored.keys()]).toEqual(['reminder-16:45']));

  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(undetermined);
  await act(async () => { await result.current.toggleNotifications(false, ['16:45']); });
  await waitFor(() => expect(stored.size).toBe(0));
});

it('recusa horários que não tocariam: nenhum ou repetidos', async () => {
  const { result } = await renderHook(useTestSession, { wrapper: Wrapper });
  await openSession(ALICE);
  await act(() => setReminderSettings(ALICE.uid, ['08:00', '20:00']));

  await act(async () => { expect(await result.current.updateReminderTimes([])).toBe(false); });
  expect(result.current.error).toBe('Ative pelo menos um horário. Para não receber avisos, desligue “Notificações”.');
  await act(async () => { expect(await result.current.updateReminderTimes(['20:00', '20:00'])).toBe(false); });
  expect(result.current.error).toBe('Há dois horários iguais. Escolha horários diferentes.');
  await act(async () => { expect(await result.current.toggleNotifications(true, ['20:00', '20:00'])).toBe(false); });
  expect(writeReminderSettings).not.toHaveBeenCalled();
  expect([...stored.keys()].sort()).toEqual(['reminder-08:00', 'reminder-20:00']);

  // Desligar nunca é recusado.
  await act(async () => { expect(await result.current.toggleNotifications(false, [])).toBe(true); });
  expect(result.current.error).toBeNull();
});

describe('sem internet', () => {
  /** O app fechado e aberto de novo, sem que o servidor responda. */
  async function reopen(current: { unmount: () => Promise<void> }) {
    await current.unmount();
    listeners.clear();
    const next = await renderHook(useTestSession, { wrapper: Wrapper });
    await openSession(ALICE);
    return next;
  }

  it('a mudança passa a valer no aparelho, sobrevive a fechar o app e é reenviada', async () => {
    const first = await renderHook(useTestSession, { wrapper: Wrapper });
    await openSession(ALICE);
    await act(() => setReminderSettings(ALICE.uid, ['08:00']));
    await waitFor(() => expect([...stored.keys()]).toEqual(['reminder-08:00']));
    jest.mocked(writeReminderSettings).mockImplementation(() => new Promise(() => undefined));

    jest.useFakeTimers();
    try {
      await act(() => { expect(first.result.current.updateReminderTimes(['09:00'])).toBe(true); });
      expect(first.result.current).toMatchObject({ settings: { reminderTimes: ['09:00'] }, isSaving: false });
      await act(() => jest.advanceTimersByTime(3999));
      expect(first.result.current.isAwaitingServer).toBe(false);
      await act(() => jest.advanceTimersByTime(1));
      expect(first.result.current).toMatchObject({ isAwaitingServer: true, error: null });

      await act(() => { first.result.current.updateReminderTimes(['10:00']); });
      expect(first.result.current.isAwaitingServer).toBe(true);
    } finally {
      jest.useRealTimers();
    }
    await waitFor(() => expect([...stored.keys()]).toEqual(['reminder-10:00']));

    let confirm!: () => void;
    jest.mocked(writeReminderSettings).mockClear()
      .mockImplementationOnce(() => new Promise((resolve) => { confirm = resolve; }));
    const { result } = await reopen(first);
    expect(result.current).toMatchObject({ settings: { reminderTimes: ['10:00'] }, isAwaitingServer: true });
    expect(writeReminderSettings).toHaveBeenCalledWith(ALICE.uid, { reminderTimes: ['10:00'], notificationsEnabled: true });

    // O valor antigo do servidor chega antes da confirmação e não desfaz a mudança.
    await act(() => setReminderSettings(ALICE.uid, ['08:00']));
    expect(result.current.settings?.reminderTimes).toEqual(['10:00']);
    await act(async () => confirm());
    await waitFor(() => expect(result.current.isAwaitingServer).toBe(false));
    expect([...stored.keys()]).toEqual(['reminder-10:00']);
  });

  it('mudanças seguidas: a resposta atrasada da primeira não desfaz a segunda', async () => {
    const { result } = await renderHook(useTestSession, { wrapper: Wrapper });
    await openSession(ALICE);
    await act(() => setReminderSettings(ALICE.uid, ['08:00', '14:00', '20:00']));
    const replies: { resolve: () => void; reject: (error: Error) => void }[] = [];
    jest.mocked(writeReminderSettings).mockImplementation(
      () => new Promise((resolve, reject) => { replies.push({ resolve, reject }); }),
    );

    await act(() => { result.current.updateReminderTimes(['14:00', '20:00']); });
    await act(() => { result.current.updateReminderTimes(['14:00']); });
    await act(async () => replies[0].reject(new Error('Falha da primeira.')));
    expect(result.current).toMatchObject({ settings: { reminderTimes: ['14:00'] }, error: null });

    await act(async () => replies[1].resolve());
    await waitFor(() => expect([...stored.keys()]).toEqual(['reminder-14:00']));
    expect(result.current).toMatchObject({ settings: { reminderTimes: ['14:00'] }, isAwaitingServer: false, error: null });
  });

  it('abrir sem rede mostra as preferências reais, e medir ainda dispensa o próximo aviso', async () => {
    const first = await renderHook(useTestSession, { wrapper: Wrapper });
    await openSession(ALICE);
    const soon = new Date(Date.now() + 60 * 60_000);
    const time = `${String(soon.getHours()).padStart(2, '0')}:${String(soon.getMinutes()).padStart(2, '0')}`;
    await act(() => setReminderSettings(ALICE.uid, [time]));
    await waitFor(() => expect(stored.size).toBe(1));

    const { result } = await reopen(first);
    expect(result.current).toMatchObject({
      settings: { reminderTimes: [time], notificationsEnabled: true }, isAwaitingServer: false,
    });
    await act(() => result.current.reportMeasurements([new Date()]));
    await waitFor(() => expect(stored.size).toBe(6));
  });

  it('se o servidor recusar depois, volta ao que ele tem e avisa', async () => {
    const { result } = await renderHook(useTestSession, { wrapper: Wrapper });
    await openSession(ALICE);
    await act(() => setReminderSettings(ALICE.uid, ['08:00']));
    let reject!: (error: Error) => void;
    jest.mocked(writeReminderSettings).mockImplementationOnce(() => new Promise((_resolve, fail) => { reject = fail; }));

    await act(() => { result.current.updateReminderTimes(['09:00']); });
    expect(result.current.settings?.reminderTimes).toEqual(['09:00']);
    await act(async () => reject(new Error('Sem permissão para salvar. Faça login novamente.')));
    await waitFor(() => expect(result.current.settings?.reminderTimes).toEqual(['08:00']));
    expect(result.current).toMatchObject({ isAwaitingServer: false, error: expect.stringMatching(/Sem permissão/) });
    await waitFor(() => expect([...stored.keys()]).toEqual(['reminder-08:00']));
  });

  it('as preferências guardadas de uma conta não valem para outra', async () => {
    const first = await renderHook(useTestSession, { wrapper: Wrapper });
    await openSession(ALICE);
    await act(() => setReminderSettings(ALICE.uid, ['08:00']));
    await first.unmount();
    const { result } = await renderHook(useTestSession, { wrapper: Wrapper });
    await openSession(BOB);
    expect(result.current.settings).toBeNull();
  });
});

it('mantém a preferência desligada quando a permissão é negada', async () => {
  const { result } = await renderHook(useTestSession, { wrapper: Wrapper });
  await openSession(ALICE);
  await act(() => setReminderSettings(ALICE.uid, ['08:00'], false));

  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(undetermined);
  jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue(undetermined);
  await act(async () => { expect(await result.current.toggleNotifications(true, ['08:00'])).toBe(false); });

  expect(writeReminderSettings).not.toHaveBeenCalled();
  expect(result.current.error).toMatch(/Permita as notificações/);
  expect(stored.size).toBe(0);
});

it('num aparelho sem permissão, avisa que os lembretes ligados não tocam e os agenda depois de permitir', async () => {
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(undetermined);
  const { result } = await renderHook(useTestSession, { wrapper: Wrapper });
  await openSession(ALICE);
  await act(() => setReminderSettings(ALICE.uid, ['08:00'], false));
  expect(result.current.areRemindersBlocked).toBe(false);

  await act(() => setReminderSettings(ALICE.uid, ['08:00']));
  await waitFor(() => expect(result.current.areRemindersBlocked).toBe(true));
  expect(result.current.error).toBeNull();
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();

  jest.mocked(Notifications.requestPermissionsAsync).mockImplementation(async () => {
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(granted);
    return granted;
  });
  await act(() => result.current.allowReminders());
  await waitFor(() => expect(result.current.areRemindersBlocked).toBe(false));
  expect([...stored.keys()]).toEqual(['reminder-08:00']);
});

it('limpa horários da conta anterior antes de receber os da nova conta', async () => {
  await renderHook(useTestSession, { wrapper: Wrapper });
  await openSession(ALICE);
  const notifyPreviousSession = listeners.get(ALICE.uid)!;
  await act(() => setReminderSettings(ALICE.uid, ['08:00']));
  await waitFor(() => expect(stored.size).toBe(1));

  await openSession(BOB);
  await waitFor(() => expect(stored.size).toBe(0));
  await act(() => notifyPreviousSession({ notificationsEnabled: true, reminderTimes: ['06:00'] }));
  await act(() => setReminderSettings(BOB.uid, ['08:00']));
  await waitFor(() =>
    expect(stored.get('reminder-08:00')?.content.data?.reminderOwner).toBe(BOB.uid),
  );
  expect([...stored.keys()]).toEqual(['reminder-08:00']);
});

it.each(['sair', 'excluir'])('cancela os lembretes da conta ao %s e preserva outros avisos locais', async (operation) => {
  const { result } = await renderHook(useTestSession, { wrapper: Wrapper });
  await openSession(ALICE);
  await act(() => setReminderSettings(ALICE.uid, ['08:00']));
  await waitFor(() => expect(stored.size).toBe(1));

  stored.set('outro-aviso', { identifier: 'outro-aviso' } as Notifications.NotificationRequest);
  await act(async () => {
    if (operation === 'sair') {
      await result.current.signOut();
    } else {
      await expect(deleteAccount(ALICE.uid)).resolves.toEqual({ status: 'deleted' });
      expect(deleteUser).toHaveBeenCalledWith(ALICE);
    }
  });

  await waitFor(() => expect([...stored.keys()]).toEqual(['outro-aviso']));
});

it('cancela também um alarme cujo agendamento ainda estava em curso ao sair', async () => {
  const { result } = await renderHook(useTestSession, { wrapper: Wrapper });
  await openSession(ALICE);
  let completeSchedule: (() => void) | undefined;
  jest.mocked(Notifications.scheduleNotificationAsync).mockImplementationOnce(
    (request) => new Promise((resolve) => {
      completeSchedule = () => {
        const identifier = request.identifier!;
        stored.set(identifier, { identifier, content: request.content } as Notifications.NotificationRequest);
        resolve(identifier);
      };
    }),
  );

  await act(() => setReminderSettings(ALICE.uid, ['08:00']));
  await waitFor(() => expect(completeSchedule).toBeDefined());
  await act(() => result.current.signOut());
  await act(() => completeSchedule?.());

  await waitFor(() => expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('reminder-08:00'));
  expect(stored.size).toBe(0);
});

it('ignora novos horários e a volta ao primeiro plano enquanto a exclusão aguarda o Auth', async () => {
  await renderHook(useTestSession, { wrapper: Wrapper });
  await openSession(ALICE);
  await act(() => setReminderSettings(ALICE.uid, ['08:00']));
  await waitFor(() => expect(stored.has('reminder-08:00')).toBe(true));
  jest.mocked(Notifications.scheduleNotificationAsync).mockClear();

  let finishAuthDeletion: (() => void) | undefined;
  jest.mocked(deleteUser).mockImplementationOnce(() => new Promise<void>((resolve) => {
    finishAuthDeletion = () => {
      authChanged(null);
      resolve();
    };
  }));
  const deletion = deleteAccount(ALICE.uid);

  try {
    await waitFor(() => expect(finishAuthDeletion).toBeDefined());
    expect(stored.size).toBe(0);
    await act(() => {
      setReminderSettings(ALICE.uid, ['09:00']);
      jest.mocked(AppState.addEventListener).mock.calls[0][1]('active');
    });
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  } finally {
    await act(async () => {
      finishAuthDeletion?.();
      await deletion;
    });
  }
  await expect(deletion).resolves.toEqual({ status: 'deleted' });
});

describe('medição pouco antes do horário', () => {
  const NOW = new Date(2026, 11, 24, 13, 0); // quinta-feira
  const OTHER_DAYS = [1, 2, 3, 4, 6, 7].map((weekday) => `reminder-14:00-${weekday}`);

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW, doNotFake: ['setTimeout', 'setInterval', 'setImmediate', 'clearTimeout', 'clearInterval', 'clearImmediate', 'nextTick', 'queueMicrotask'] });
  });
  afterEach(() => jest.useRealTimers());

  async function openWithReminders() {
    const { result } = await renderHook(useTestSession, { wrapper: Wrapper });
    await openSession(ALICE);
    await act(() => setReminderSettings(ALICE.uid, ['08:00', '14:00', '20:00']));
    await waitFor(() => expect(stored.size).toBe(3));
    return result;
  }

  it('pula só o próximo aviso e mantém o horário nos outros dias', async () => {
    const result = await openWithReminders();
    await act(() => result.current.reportMeasurements([NOW]));

    await waitFor(() => expect([...stored.keys()].sort()).toEqual(['reminder-08:00', ...OTHER_DAYS, 'reminder-20:00']));
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({
      identifier: 'reminder-14:00-6',
      trigger: { type: 'weekly', weekday: 6, hour: 14, minute: 0, channelId: 'reminders' },
    }));
  });

  it('devolve o aviso quando a medição é apagada', async () => {
    const result = await openWithReminders();
    await act(() => result.current.reportMeasurements([NOW]));
    await waitFor(() => expect(stored.has('reminder-14:00')).toBe(false));

    await act(() => result.current.reportMeasurements([]));
    await waitFor(() => expect([...stored.keys()].sort()).toEqual(['reminder-08:00', 'reminder-14:00', 'reminder-20:00']));
  });

  it('volta à repetição diária quando o app é reaberto depois do horário', async () => {
    const result = await openWithReminders();
    await act(() => result.current.reportMeasurements([NOW]));
    await waitFor(() => expect(stored.has('reminder-14:00')).toBe(false));

    jest.setSystemTime(new Date(2026, 11, 24, 14, 30));
    await act(() => { jest.mocked(AppState.addEventListener).mock.calls[0][1]('active'); });
    await waitFor(() => expect([...stored.keys()].sort()).toEqual(['reminder-08:00', 'reminder-14:00', 'reminder-20:00']));
  });

  it('a medição de uma conta não dispensa o aviso da outra', async () => {
    const result = await openWithReminders();
    await act(() => result.current.reportMeasurements([NOW]));
    await waitFor(() => expect(stored.has('reminder-14:00')).toBe(false));

    await openSession(BOB);
    await act(() => setReminderSettings(BOB.uid, ['14:00']));
    await waitFor(() => expect([...stored.keys()]).toEqual(['reminder-14:00']));
  });

  it('avisar de novo: agenda o segundo aviso, lembra a escolha e o dispensa ao medir', async () => {
    const result = await openWithReminders();
    await act(() => result.current.toggleFollowUp(true));
    await waitFor(() => expect(stored.has('reminder-14:00-again')).toBe(true));
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('bp-tracker:reminder-follow-up', 'true');
    expect(stored.get('reminder-14:00-again')?.content.title).toBe('Lembrete: medir sua pressão');
    expect(stored.size).toBe(6);

    await act(() => result.current.reportMeasurements([NOW]));
    await waitFor(() => expect(stored.has('reminder-14:00-again')).toBe(false));
    expect(stored.has('reminder-20:00-again')).toBe(true);

    await act(() => result.current.toggleFollowUp(false));
    await waitFor(() => expect([...stored.keys()].filter((key) => key.includes('again'))).toEqual([]));
  });

  it('avisar de novo volta ligado na próxima abertura e avisa quando não consegue guardar', async () => {
    await AsyncStorage.setItem('bp-tracker:reminder-follow-up', 'true');
    const { result } = await renderHook(useTestSession, { wrapper: Wrapper });
    await openSession(ALICE);
    await act(() => setReminderSettings(ALICE.uid, ['08:00']));
    await waitFor(() => expect([...stored.keys()]).toEqual(['reminder-08:00', 'reminder-08:00-again']));
    expect(result.current.hasFollowUp).toBe(true);

    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('disk'));
    await act(() => result.current.toggleFollowUp(false));
    expect(result.current.error).toBe('Não foi possível guardar sua escolha. Tente novamente.');
    expect(result.current.hasFollowUp).toBe(true);
  });

  it('medir tira da barra só os lembretes que já tinham aparecido', async () => {
    const shown = (identifier: string, date: number) =>
      ({ date, request: { identifier } }) as Notifications.Notification;
    jest.mocked(Notifications.getPresentedNotificationsAsync).mockResolvedValue([
      shown('reminder-08:00', NOW.getTime() - 60_000),
      shown('reminder-08:00-again', NOW.getTime()),
      shown('reminder-14:00', NOW.getTime() + 1),
      shown('outro-aviso', NOW.getTime() - 60_000),
    ]);
    const result = await openWithReminders();

    await act(() => result.current.reportMeasurements([]));
    expect(Notifications.dismissNotificationAsync).not.toHaveBeenCalled();

    // Em qualquer ordem, vale a medição mais recente.
    await act(() => result.current.reportMeasurements([new Date(NOW.getTime() - 3_600_000), NOW]));
    await waitFor(() => expect(Notifications.dismissNotificationAsync).toHaveBeenCalledTimes(2));
    expect(jest.mocked(Notifications.dismissNotificationAsync).mock.calls.flat()).toEqual([
      'reminder-08:00', 'reminder-08:00-again',
    ]);
  });

  describe('"Lembrar em 30 min"', () => {
    /** Como o `ReminderNotificationsService.kt` deixa a agenda depois do toque no botão. */
    function snoozeAt(date: Date, owner = ALICE.uid) {
      stored.set('reminder-snoozed', {
        identifier: 'reminder-snoozed',
        content: { data: { reminderOwner: owner } } as unknown as Notifications.NotificationContent,
        trigger: { type: 'date', repeats: false, value: date.getTime() + 30 * 60_000 } as unknown as Notifications.NotificationTrigger,
      });
    }

    it('aparece no lembrete; com "Avisar de novo", só no segundo aviso', async () => {
      const result = await openWithReminders();
      expect(Notifications.setNotificationCategoryAsync).toHaveBeenCalledWith('reminder', [
        { identifier: 'snooze', buttonTitle: 'Lembrar em 30 min', options: { opensAppToForeground: false } },
      ]);
      expect(stored.get('reminder-14:00')?.content.categoryIdentifier).toBe('reminder');

      await act(() => result.current.toggleFollowUp(true));
      await waitFor(() => expect(stored.get('reminder-14:00-again')?.content.categoryIdentifier).toBe('reminder'));
      expect(stored.get('reminder-14:00')?.content.categoryIdentifier).toBeUndefined();
    });

    it('sem o botão, os lembretes são agendados do mesmo jeito', async () => {
      jest.mocked(Notifications.setNotificationCategoryAsync).mockRejectedValue(new Error('indisponível'));
      const result = await openWithReminders();
      expect(result.current.error).toBeNull();
    });

    it('abrir o app sem medir mantém o aviso adiado; medir depois o cancela', async () => {
      const result = await openWithReminders();
      snoozeAt(new Date(NOW.getTime() + 40_000));
      await act(async () => { jest.mocked(AppState.addEventListener).mock.calls[0][1]('active'); });
      await act(() => result.current.reportMeasurements([new Date(NOW.getTime() - 60_000)]));
      expect(stored.has('reminder-snoozed')).toBe(true);

      // O horário da medição não tem os segundos do toque.
      await act(() => result.current.reportMeasurements([NOW]));
      await waitFor(() => expect(stored.has('reminder-snoozed')).toBe(false));
      expect(stored.has('reminder-20:00')).toBe(true);
    });

    it('desligar os lembretes ou entrar com outra conta cancela o aviso adiado', async () => {
      const result = await openWithReminders();
      snoozeAt(NOW);
      await act(async () => { await result.current.toggleNotifications(false, ['08:00']); });
      await waitFor(() => expect(stored.size).toBe(0));

      snoozeAt(NOW);
      await openSession(BOB);
      await act(() => setReminderSettings(BOB.uid, ['14:00']));
      await waitFor(() => expect([...stored.keys()]).toEqual(['reminder-14:00']));
    });
  });

  it('falha ao limpar a barra não vira erro de lembrete na tela', async () => {
    jest.mocked(Notifications.getPresentedNotificationsAsync).mockRejectedValue(new Error('indisponível'));
    const result = await openWithReminders();
    await act(() => result.current.reportMeasurements([NOW]));
    await waitFor(() => expect(Notifications.getPresentedNotificationsAsync).toHaveBeenCalled());
    expect(result.current.error).toBeNull();
  });

  it('não refaz a agenda a cada medição que não muda os avisos', async () => {
    const result = await openWithReminders();
    jest.mocked(Notifications.scheduleNotificationAsync).mockClear();
    await act(() => result.current.reportMeasurements([new Date(2026, 11, 24, 9, 0)]));
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
