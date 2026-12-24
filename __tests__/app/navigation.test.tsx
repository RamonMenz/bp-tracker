import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Stack, Tabs, router } from 'expo-router';
import { Text, View } from 'react-native';

// Roteador REAL com as rotas e os gates reais de navegação; só sessão, aceite, armazenamento e o
// conteúdo das telas são simulados. Cobre o que os testes de cada gate, com o router mockado, não
// enxergam: quantas cópias de cada tela ficam montadas na pilha.
import RootLayout from '../../app/_layout';
import OnboardingRoute from '../../app/onboarding';
import Index from '../../app/index';

const mockSession = { user: null as { uid: string } | null, isLoading: false, sessionEpoch: null };
const mockConsent = { status: 'accepted' as 'accepted' | 'required' };
const mockHasSeenOnboarding = jest.fn();

jest.mock('../../global.css', () => ({}), { virtual: true });
jest.mock('react-native-gesture-handler', () => {
  const { View: MockView } = jest.requireActual('react-native');
  return { GestureHandlerRootView: MockView };
});
jest.mock('@/features/auth/useSession', () => ({
  useSession: () => mockSession,
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/features/auth/AccountDeletionProvider', () => ({
  AccountDeletionProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/features/privacy/usePrivacyConsent', () => ({
  usePrivacyConsent: () => ({ status: mockConsent.status, getHasConsent: () => mockConsent.status === 'accepted' }),
}));
jest.mock('@/features/onboarding/onboarding-seen.storage', () => ({
  hasSeenOnboarding: () => mockHasSeenOnboarding(),
  markOnboardingSeen: jest.fn(),
}));
jest.mock('@/features/reminders/useNotificationRedirect', () => ({ useNotificationRedirect: jest.fn() }));
jest.mock('@/features/readings/useResumeInterruptedWrites', () => ({ useResumeInterruptedWrites: jest.fn() }));
jest.mock('@/features/reminders/useForegroundPush', () => ({ useForegroundPush: jest.fn() }));
jest.mock('@/features/reminders/useReminderSettings', () => ({
  ReminderSettingsProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/screens/OnboardingScreen', () => {
  const { Pressable, Text: MockText } = jest.requireActual('react-native');
  return {
    OnboardingScreen: ({ onFinish }: { onFinish: (destination?: 'settings') => void }) => (
      <>
        <Pressable onPress={() => onFinish()}>
          <MockText>Pular</MockText>
        </Pressable>
        <Pressable onPress={() => onFinish('settings')}>
          <MockText>Configurar lembretes</MockText>
        </Pressable>
      </>
    ),
  };
});

const stub = (label: string) =>
  function Stub() {
    return (
      <View>
        <Text>{label}</Text>
      </View>
    );
  };

const ROUTES = {
  _layout: RootLayout,
  index: Index,
  onboarding: OnboardingRoute,
  consent: stub('tela-consentimento'),
  '(auth)/_layout': () => <Stack />,
  '(auth)/sign-in': stub('tela-login'),
  '(app)/_layout': () => <Tabs />,
  '(app)/index': stub('tela-registrar'),
  '(app)/settings': stub('tela-ajustes'),
};

/** Todas as cópias montadas, inclusive as escondidas sob outra tela da pilha. */
const mounted = (label: string) => screen.queryAllByText(label, { includeHiddenElements: true });

async function settle(): Promise<void> {
  await act(async () => {
    await jest.runOnlyPendingTimersAsync();
  });
}

async function openApp(): Promise<void> {
  await renderRouter(ROUTES);
  await settle();
}

async function press(label: string): Promise<void> {
  await fireEvent.press(screen.getByText(label));
  await settle();
}

beforeEach(() => {
  mockSession.user = { uid: 'user-1' };
  mockConsent.status = 'accepted';
  mockHasSeenOnboarding.mockResolvedValue(false);
});

describe('navegação de entrada não duplica a tela Registrar', () => {
  it('depois de pular as boas-vindas, há uma só tela Registrar e Voltar não reabre nada', async () => {
    await openApp();
    await press('Pular');

    expect(mounted('tela-registrar')).toHaveLength(1);
    expect(mounted('Pular')).toHaveLength(0);
    expect(router.canGoBack()).toBe(false);
  });

  it('"Configurar lembretes" leva a Ajustes sem duplicar (app)', async () => {
    await openApp();
    await press('Configurar lembretes');

    await waitFor(() => expect(screen.getByText('tela-ajustes')).toBeOnTheScreen());
    expect(mounted('tela-registrar').length).toBeLessThanOrEqual(1);
    expect(mounted('Pular')).toHaveLength(0);
  });

  it('reaberto por Ajustes, pular volta à única tela Registrar', async () => {
    mockHasSeenOnboarding.mockResolvedValue(true);
    await openApp();
    await act(async () => router.navigate('/(app)/settings'));
    await act(async () => router.push('/onboarding'));
    await settle();
    await press('Pular');

    expect(mounted('tela-registrar')).toHaveLength(1);
    expect(mounted('Pular')).toHaveLength(0);
  });

  it('no login, há uma só tela Registrar', async () => {
    mockHasSeenOnboarding.mockResolvedValue(true);
    mockSession.user = null;
    await openApp();
    expect(screen.getByText('tela-login')).toBeOnTheScreen();

    mockSession.user = { uid: 'user-1' };
    await act(async () => router.setParams({ sessao: '1' }));
    await settle();

    expect(mounted('tela-registrar')).toHaveLength(1);
    expect(mounted('tela-login')).toHaveLength(0);
    expect(router.canGoBack()).toBe(false);
  });

  it('no fim do consentimento (e das boas-vindas em seguida), há uma só tela Registrar', async () => {
    mockConsent.status = 'required';
    await openApp();
    expect(screen.getByText('tela-consentimento')).toBeOnTheScreen();

    mockConsent.status = 'accepted';
    await act(async () => router.setParams({ aceite: '1' }));
    await settle();
    await press('Pular');

    expect(mounted('tela-registrar')).toHaveLength(1);
    expect(mounted('tela-consentimento')).toHaveLength(0);
    expect(router.canGoBack()).toBe(false);
  });
});
