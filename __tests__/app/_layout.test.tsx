import { render } from '@testing-library/react-native';
import { StatusBar } from 'react-native';

// Fora de src/ (não elegível para o alias @/) — aponta para o arquivo de rota real em
// app/_layout.tsx. Mesmo motivo dos outros testes de rota em __tests__/: um .test.tsx dentro de
// app/ viraria rota de verdade.
import RootLayout from '../../app/_layout';

const mockUseSession = jest.fn();
const mockUseAuthRedirect = jest.fn();
const mockUseOnboardingGate = jest.fn();
const mockUseConsentGate = jest.fn();
const mockUseNotificationRedirect = jest.fn();
const mockUseForegroundPush = jest.fn();
let mockScheme: 'light' | 'dark' = 'light';
jest.mock('@/theme/useColorScheme', () => ({ useColorScheme: () => mockScheme }));

// RootNavigator não é exportado — só o RootLayout. O único jeito de observar "useOnboardingGate
// foi chamado com (user, isLoading)" é montar a árvore de verdade e espiar o hook por fora,
// exatamente como este mock faz.
// global.css não é JS — sem stub o Jest tenta compilar Tailwind como módulo e quebra na
// importação de app/_layout.tsx. Nenhum transform do projeto lida com .css (é o Metro, no bundle
// real, quem processa isto via NativeWind); `virtual: true` porque o arquivo nem chega a existir
// do ponto de vista do resolver depois de mockado.
jest.mock('../../global.css', () => ({}), { virtual: true });

jest.mock('expo-router', () => ({ Stack: () => null }));

// GestureHandlerRootView chama um módulo nativo (RNGestureHandlerModule.install) que não existe
// neste ambiente de teste — o projeto não tem o setup oficial de jest do
// react-native-gesture-handler configurado globalmente, e não é o alvo deste teste. Um `View`
// comum preserva o suficiente (renderiza os filhos) sem precisar do módulo nativo.
jest.mock('react-native-gesture-handler', () => {
  const { View } = jest.requireActual('react-native');
  return { GestureHandlerRootView: View };
});

jest.mock('@/features/auth/useSession', () => ({
  useSession: () => mockUseSession(),
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('@/features/auth/deleteAccount', () => ({
  deleteAccount: jest.fn(),
  watchPendingAccountDeletion: jest.fn(() => () => undefined),
}));

jest.mock('@/features/auth/useAuthRedirect', () => ({ useAuthRedirect: (...args: unknown[]) => mockUseAuthRedirect(...args) }));

jest.mock('@/features/onboarding/useOnboardingGate', () => ({
  useOnboardingGate: (...args: unknown[]) => mockUseOnboardingGate(...args),
}));

jest.mock('@/features/privacy/useConsentGate', () => ({
  ConsentGateContext: jest.requireActual<typeof import('react')>('react').createContext(null),
  useConsentGate: (...args: unknown[]) => mockUseConsentGate(...args),
}));

jest.mock('@/features/reminders/useNotificationRedirect', () => ({
  useNotificationRedirect: (...args: unknown[]) => mockUseNotificationRedirect(...args),
}));

jest.mock('@/features/readings/useResumeInterruptedWrites', () => ({ useResumeInterruptedWrites: jest.fn() }));
jest.mock('@/features/reminders/useForegroundPush', () => ({
  useForegroundPush: (...args: unknown[]) => mockUseForegroundPush(...args),
}));

jest.mock('@/features/reminders/useReminderSettings', () => ({
  ReminderSettingsProvider: ({ children }: { children: React.ReactNode }) => children,
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockUseConsentGate.mockReturnValue({ hasConsent: true });
});

describe('RootLayout — gate de onboarding', () => {
  /**
   * Cobertura mínima do Prompt 3, item 2: `useOnboardingGate` precisa estar ligado ao MESMO
   * `user`/`isLoading` de `useSession`, ao lado de `useAuthRedirect` — não uma suíte inteira sobre
   * o `_layout`, só a garantia de que o fio foi conectado.
   */
  it('chama useOnboardingGate com o user e o isLoading da sessão', async () => {
    const user = { uid: 'user-1' };
    mockUseSession.mockReturnValue({ user, isLoading: false });

    await render(<RootLayout />);

    expect(mockUseOnboardingGate).toHaveBeenCalledWith(user, false);
    expect(mockUseAuthRedirect).toHaveBeenCalledWith(user, false);
  });

  it('não decide nada enquanto a sessão ainda carrega', async () => {
    mockUseSession.mockReturnValue({ user: null, isLoading: true });

    await render(<RootLayout />);

    expect(mockUseOnboardingGate).toHaveBeenCalledWith(null, true);
  });
});

describe('RootLayout — consentimento antes do onboarding', () => {
  it('chama useConsentGate com o user, o isLoading e o epoch da sessão', async () => {
    const user = { uid: 'user-1' };
    const sessionEpoch = { id: 1 };
    mockUseSession.mockReturnValue({ user, isLoading: false, sessionEpoch });

    await render(<RootLayout />);

    expect(mockUseConsentGate).toHaveBeenCalledWith(user, false, sessionEpoch);
  });

  it('segura o onboarding (isLoading = true) enquanto não há aceite da versão vigente', async () => {
    const user = { uid: 'user-1' };
    mockUseSession.mockReturnValue({ user, isLoading: false });
    mockUseConsentGate.mockReturnValue({ hasConsent: false });

    await render(<RootLayout />);

    expect(mockUseOnboardingGate).toHaveBeenCalledWith(user, true);
  });
});

describe('RootLayout — barra do sistema', () => {
  // O app desenha atrás dela: ícones da cor do fundo deixam o relógio e a bateria invisíveis.
  it.each([['light', 'dark-content'], ['dark', 'light-content']] as const)('no tema %s, os ícones são %s', async (scheme, style) => {
    mockScheme = scheme;
    mockUseSession.mockReturnValue({ user: null, isLoading: false });
    const push = jest.spyOn(StatusBar, 'pushStackEntry');

    const view = await render(<RootLayout />);
    const applied = push.mock.calls.map(([props]) => props.barStyle);
    await view.unmount();
    push.mockRestore();

    expect(applied).toEqual([style]);
  });
});
