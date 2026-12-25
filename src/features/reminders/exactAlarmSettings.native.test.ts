import { Linking } from 'react-native';

import { openExactAlarmSettings } from './localReminders.native';

jest.mock('expo-notifications', () => ({}));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

afterEach(() => jest.restoreAllMocks());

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
