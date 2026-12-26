import { act, renderHook } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';

import { useNotificationRedirect } from './useNotificationRedirect.native';

const mockPush = jest.fn();
const mockIsReady = jest.fn();
const mockAddListener = jest.fn();
const mockRouter = { push: mockPush, canDismiss: () => false };
const mockNavigation = { isReady: mockIsReady, addListener: mockAddListener };

jest.mock('expo-notifications', () => ({
  useLastNotificationResponse: jest.fn(),
  clearLastNotificationResponse: jest.fn(),
}));
jest.mock('expo-router', () => ({
  useNavigationContainerRef: () => mockNavigation,
  useRouter: () => mockRouter,
}));

const response: Notifications.NotificationResponse = {
  actionIdentifier: 'default',
  notification: {
    date: 0,
    request: {
      identifier: 'reminder-08:00',
      trigger: null,
      content: {
        data: { deeplink: 'bptracker://record', reminderOwner: 'alice' },
        title: null,
        subtitle: null,
        body: null,
        categoryIdentifier: null,
        sound: null,
      },
    },
  },
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(Notifications.useLastNotificationResponse).mockReturnValue(response);
  mockIsReady.mockReturnValue(false);
});

it('espera a navegação e o consentimento no cold start, depois abre o formulário', async () => {
  let onReady: (() => void) | undefined;
  mockAddListener.mockImplementation((_event: string, listener: () => void) => {
    onReady = listener;
    return jest.fn();
  });
  const { rerender } = await renderHook(
    (canOpenRecord: boolean) => useNotificationRedirect(canOpenRecord, 'alice'),
    { initialProps: false },
  );
  expect(mockAddListener).not.toHaveBeenCalled();
  expect(mockPush).not.toHaveBeenCalled();

  await rerender(true);
  expect(mockAddListener).toHaveBeenCalledWith('ready', expect.any(Function));
  expect(mockPush).not.toHaveBeenCalled();

  await act(() => onReady?.());
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/(app)', params: { autoFocus: 'systolic' } });
  expect(Notifications.clearLastNotificationResponse).toHaveBeenCalledTimes(1);
});

it('consome o toque de um lembrete antigo sem navegar na sessão de outra conta', async () => {
  mockIsReady.mockReturnValue(true);
  await renderHook(() => useNotificationRedirect(true, 'bob'));
  expect(Notifications.clearLastNotificationResponse).toHaveBeenCalledTimes(1);
  expect(mockPush).not.toHaveBeenCalled();
});
