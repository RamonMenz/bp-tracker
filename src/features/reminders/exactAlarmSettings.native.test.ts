import { Linking, Platform } from 'react-native';

import * as Notifications from 'expo-notifications';

import { allowLocalReminders, canAndroidDelayReminders, openExactAlarmSettings } from './localReminders.native';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3, NONE: 0 },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(async () => ({ granted: false })),
  setNotificationChannelAsync: jest.fn(),
}));
const mockCanScheduleExactAlarms = jest.fn();
jest.mock('expo', () => ({ requireNativeModule: () => ({ canScheduleExactAlarms: mockCanScheduleExactAlarms }) }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { android: { package: 'com.exemplo.app' } } } }));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

afterEach(() => jest.restoreAllMocks());

it('só diz que o Android pode atrasar os avisos quando falta a permissão de alarmes', () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  mockCanScheduleExactAlarms.mockReturnValueOnce(false).mockReturnValueOnce(true).mockImplementationOnce(() => { throw new Error('sem módulo'); });
  expect([canAndroidDelayReminders(), canAndroidDelayReminders(), canAndroidDelayReminders()]).toEqual([true, false, false]);
});

it('abre a lista de alarmes do Android', async () => {
  const sendIntent = jest.spyOn(Linking, 'sendIntent').mockResolvedValue(undefined);
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
  await openExactAlarmSettings();
  expect(sendIntent).toHaveBeenCalledWith('android.settings.REQUEST_SCHEDULE_EXACT_ALARM');
  expect(openSettings).not.toHaveBeenCalled();
});

it('sem essa tela, abre as configurações do app; sem nenhuma, explica em português', async () => {
  jest.spyOn(Linking, 'sendIntent').mockRejectedValue(new Error('Could not launch Intent'));
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
  await openExactAlarmSettings();
  expect(openSettings).toHaveBeenCalledTimes(1);

  openSettings.mockRejectedValue(new Error('no settings'));
  await expect(openExactAlarmSettings()).rejects.toThrow('Não foi possível abrir as configurações do aparelho.');
});

describe('permitir as notificações', () => {
  function setUp(permission: { granted: boolean; canAskAgain: boolean }, importance: number) {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.mocked(Notifications.requestPermissionsAsync).mockClear();
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(permission as Notifications.NotificationPermissionsStatus);
    jest.mocked(Notifications.setNotificationChannelAsync).mockResolvedValue({ importance } as Notifications.NotificationChannel);
    const sendIntent = jest.spyOn(Linking, 'sendIntent').mockResolvedValue(undefined);
    sendIntent.mockClear();
    return sendIntent;
  }

  it('pergunta quando o Android ainda deixa, sem abrir as configurações mesmo se a resposta for não', async () => {
    const sendIntent = setUp({ granted: false, canAskAgain: true }, 3);
    await allowLocalReminders();
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(sendIntent).not.toHaveBeenCalled();
  });

  it.each([
    ['o Android não deixa mais perguntar', { granted: false, canAskAgain: false }, 3],
    ['só o canal dos lembretes foi desligado', { granted: true, canAskAgain: true }, 0],
  ])('abre as notificações do app quando %s', async (_case, permission, importance) => {
    const sendIntent = setUp(permission, importance);
    await allowLocalReminders();
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(sendIntent).toHaveBeenCalledWith('android.settings.APP_NOTIFICATION_SETTINGS', [
      { key: 'android.provider.extra.APP_PACKAGE', value: 'com.exemplo.app' },
    ]);
  });
});
