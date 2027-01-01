import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AppState, Linking, Platform } from 'react-native';

import { AccountDeletionProvider } from '@/features/auth/AccountDeletionProvider';
import { deleteAccount, finishDeletionDoneElsewhere, watchPendingAccountDeletion } from '@/features/auth/deleteAccount';
import { formatShortDate } from '@/lib/datetime';
import { PRIVACY_POLICY_URL } from '@/lib/legal';
import * as logger from '@/lib/logger';

// Fora de src/ (não elegível para o alias @/) — aponta para o arquivo de rota real em
// app/(app)/settings.tsx. Este teste vive em __tests__/ (fora da árvore que o Expo Router varre)
// porque um .test.tsx dentro de app/(app)/ vira rota de verdade e aparece como item extra na
// barra de abas — ver commit que moveu este arquivo para cá.
import SettingsScreen from '../../../app/(app)/settings';

const toggleNotificationsMock = jest.fn<Promise<boolean>, [boolean]>();
const updateReminderTimesMock = jest.fn<boolean, [string[]]>();
const mockPush = jest.fn();

// A espera contra o toque duplo é testada em ConfirmDialog.test.tsx.
jest.mock('@/components/ui/useIsSettled', () => ({ useIsSettled: () => true }));
jest.mock('@/features/readings/readings.repo', () => ({ checkUnsentOnSignOut: jest.fn().mockResolvedValue('none') }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('@/features/auth/useSession', () => ({
  useSession: jest.fn(),
}));

jest.mock('@/features/reminders/useReminderSettings', () => ({
  useReminderSettings: jest.fn(),
}));

const mockOpenExactAlarmSettings = jest.fn();
let mockCanDelay = true;
jest.mock('@/features/reminders/localReminders', () => ({
  canAndroidDelayReminders: () => mockCanDelay,
  openExactAlarmSettings: () => mockOpenExactAlarmSettings(),
}));

jest.mock('@/features/auth/deleteAccount', () => ({
  deleteAccount: jest.fn(),
  watchPendingAccountDeletion: jest.fn(),
  finishDeletionDoneElsewhere: jest.fn().mockResolvedValue(false),
}));

// Mesmo motivo dos mocks acima: a tela consome o contexto de tema, e estes testes são sobre os
// switches de lembrete — não sobre o tema. O seletor de tema tem cobertura própria em
// __tests__/features/theme/, com o provider de verdade.
jest.mock('@/features/theme/useThemePreference', () => ({
  useThemePreference: jest.fn(),
}));

// O aceite vem de um listener do Firestore — fora do escopo destes testes de tela.
jest.mock('@/features/privacy/usePrivacyConsent', () => ({
  usePrivacyConsent: jest.fn(),
}));

const { usePrivacyConsent } = jest.requireMock('@/features/privacy/usePrivacyConsent') as {
  usePrivacyConsent: jest.Mock;
};
const { useSession } = jest.requireMock('@/features/auth/useSession') as {
  useSession: jest.Mock;
};
const { useReminderSettings } = jest.requireMock('@/features/reminders/useReminderSettings') as {
  useReminderSettings: jest.Mock;
};
const { useThemePreference } = jest.requireMock('@/features/theme/useThemePreference') as {
  useThemePreference: jest.Mock;
};

beforeEach(() => {
  jest.clearAllMocks();

  useSession.mockReturnValue({ user: null, signOut: jest.fn(), isLoading: false });
  useReminderSettings.mockReturnValue({
    settings: { notificationsEnabled: false, reminderTimes: ['08:00', '14:00', '20:00'] },
    updateReminderTimes: updateReminderTimesMock,
    toggleNotifications: toggleNotificationsMock,
    isSaving: false,
    error: null,
  });
  jest.mocked(deleteAccount).mockReset();
  jest.mocked(watchPendingAccountDeletion).mockImplementation(() => () => undefined);
  useThemePreference.mockReturnValue({ preference: 'system', setPreference: jest.fn() });
  usePrivacyConsent.mockReturnValue({ status: 'loading', consent: null });
});

describe('SettingsScreen — conta conectada', () => {
  const displayName = 'Pessoa de Exemplo';
  const email = 'Pessoa.Teste+S0@example.com';
  const preserveLineBreaks = { normalizer: (text: string) => text };

  function setSessionUser(user: { displayName: string | null; email: string | null } | null) {
    useSession.mockReturnValue({ user, signOut: jest.fn(), isLoading: false });
  }

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ['nome e e-mail', { displayName, email }, `Conta conectada\n${displayName}\n${email}`],
    ['só e-mail', { displayName: null, email }, `Conta conectada\n${email}`],
    ['só nome', { displayName, email: null }, `Conta conectada\n${displayName}`],
    ['campos ausentes', { displayName: null, email: null }, 'Conta conectada'],
  ])('exibe a conta com %s', async (_case, user, expectedText) => {
    setSessionUser(user);

    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

    const account = screen.getByText(expectedText, preserveLineBreaks);
    expect(account).toBeVisible();
    expect(account).toHaveProp('accessible', true);
    expect(account).toHaveAccessibleName(expectedText.replaceAll('\n', ' '));
  });

  it('oferece o e-mail longo inteiro em texto selecionável, com quebra livre e fonte escalável', async () => {
    const longEmail = `${'contateste'.repeat(6)}@${'exemplo'.repeat(8)}.example.com`;
    setSessionUser({ displayName: null, email: longEmail });

    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

    const account = screen.getByText(`Conta conectada\n${longEmail}`, preserveLineBreaks);
    expect(account).toHaveProp('selectable', true);
    expect(account.props.numberOfLines ?? 0).toBe(0);
    expect(account.props.allowFontScaling).not.toBe(false);
    expect(account.props.maxFontSizeMultiplier ?? 0).toBe(0);
  });

  it('atualiza a conta ao trocar de sessão e remove a linha ao sair', async () => {
    setSessionUser({ displayName, email });
    const { rerender } = await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    expect(screen.getByText(`Conta conectada\n${displayName}\n${email}`, preserveLineBreaks)).toBeVisible();

    const nextEmail = 'outra.conta@example.org';
    setSessionUser({ displayName: null, email: nextEmail });
    await rerender(<SettingsScreen />);

    expect(screen.getByText(`Conta conectada\n${nextEmail}`, preserveLineBreaks)).toBeVisible();
    expect(screen.queryByText(/Pessoa de Exemplo|Pessoa\.Teste/)).toBeNull();

    setSessionUser(null);
    await rerender(<SettingsScreen />);

    expect(screen.queryByText(/Conta conectada/)).toBeNull();
  });

  it('exibe a conta sem enviar dados ao logger nem escrever no armazenamento', async () => {
    const logError = jest.spyOn(logger, 'logError');
    const setItem = jest.spyOn(AsyncStorage, 'setItem');
    const mergeItem = jest.spyOn(AsyncStorage, 'mergeItem');
    const multiSet = jest.spyOn(AsyncStorage, 'multiSet');
    const multiMerge = jest.spyOn(AsyncStorage, 'multiMerge');
    setSessionUser({ displayName, email });

    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

    expect(screen.getByText(`Conta conectada\n${displayName}\n${email}`, preserveLineBreaks)).toBeVisible();
    expect(logError).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(mergeItem).not.toHaveBeenCalled();
    expect(multiSet).not.toHaveBeenCalled();
    expect(multiMerge).not.toHaveBeenCalled();
  });
});

/**
 * O Switch nativo do RN mede menos que o alvo de toque mínimo de 48×48dp exigido pelo CLAUDE.md
 * §4.7 — quem responde ao toque e é anunciado pelo leitor de tela passou a ser um Pressable de
 * 48dp por fora, com o Switch dentro dele só desenhando o estado visual
 * (pointerEvents="none"/importantForAccessibility="no-hide-descendants"). Os testes abaixo cobrem
 * exatamente essa migração: o controle é localizado pelo rótulo/role "switch" — não pelo tipo do
 * Switch — e o toque nele precisa disparar a mesma lógica que antes vivia em onValueChange.
 */
describe('SettingsScreen — alvo de toque dos switches', () => {
  it('na Web mostra a disponibilidade no Android e oculta os controles de lembretes', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'web');
    try {
      await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

      expect(screen.getByText(/disponíveis apenas no app Android/)).toBeVisible();
      expect(screen.getByText(/Na Web, o recurso está indisponível/)).toBeVisible();
      expect(screen.queryByRole('switch', { name: 'Ativar notificações de lembrete' })).toBeNull();
    } finally {
      platform.restore();
    }
  });

  it('chama toggleNotifications ao tocar no controle de notificações', async () => {
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

    const toggle = screen.getByRole('switch', { name: 'Ativar notificações de lembrete' });
    fireEvent.press(toggle);

    expect(toggleNotificationsMock).toHaveBeenCalledTimes(1);
    expect(toggleNotificationsMock).toHaveBeenCalledWith(true, ['08:00', '14:00', '20:00']);
  });

  // Os três horários já aparecem ativos: ligar não pode exigir salvá-los antes.
  it('sem horários salvos, liga com os que estão na tela', async () => {
    useReminderSettings.mockReturnValue({
      settings: { notificationsEnabled: false, reminderTimes: [] },
      toggleNotifications: toggleNotificationsMock, isSaving: false, error: null,
    });
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    fireEvent.press(screen.getByRole('switch', { name: 'Ativar notificações de lembrete' }));
    expect(toggleNotificationsMock).toHaveBeenCalledWith(true, ['08:00', '14:00', '20:00']);
  });

  it('sem as preferências, não mostra os lembretes como desligados', async () => {
    useReminderSettings.mockReturnValue({ settings: null, isSaving: false, error: null });
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    expect(screen.getByText(/^Carregando suas preferências\./)).toBeTruthy();
    expect(screen.queryByText(/^Desligadas\./)).toBeNull();
  });

  it('não chama toggleNotifications ao tocar no controle desabilitado durante o salvamento', async () => {
    useReminderSettings.mockReturnValue({
      settings: { notificationsEnabled: false, reminderTimes: ['08:00', '14:00', '20:00'] },
      updateReminderTimes: updateReminderTimesMock,
      toggleNotifications: toggleNotificationsMock,
      isSaving: true,
      error: null,
    });

    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

    const toggle = screen.getByRole('switch', { name: 'Ativar notificações de lembrete' });
    expect(toggle.props.accessibilityState?.disabled).toBe(true);

    fireEvent.press(toggle);

    expect(toggleNotificationsMock).not.toHaveBeenCalled();
  });
});

it('sem resposta do servidor, diz que a mudança já vale no aparelho e falta enviar', async () => {
  useReminderSettings.mockReturnValue({
    settings: { notificationsEnabled: true, reminderTimes: ['08:00'] },
    isSaving: false,
    isAwaitingServer: true,
    error: null,
  });
  await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
  expect(screen.getByText(/já vale neste aparelho e será enviada quando a internet voltar/)).toBeTruthy();
});

describe('SettingsScreen — horários dos lembretes', () => {
  const row = (position: number) => {
    const time = screen.getByRole('button', { name: new RegExp(`^Horário ${position}:`) });
    const toggle = screen.getByRole('switch', { name: `Ativar horário ${position}` });
    return `${/\d\d:\d\d/.exec(String(time.props.accessibilityLabel))?.[0]} ${toggle.props.accessibilityState?.checked ? 'sim' : 'não'}`;
  };
  const rows = () => [row(1), row(2), row(3)];
  function mockSettings(reminderTimes: string[], notificationsEnabled = true, sessionEpoch: object | null = null) {
    useSession.mockReturnValue({ user: null, signOut: jest.fn(), isLoading: false, sessionEpoch });
    useReminderSettings.mockReturnValue({
      settings: { notificationsEnabled, reminderTimes },
      updateReminderTimes: updateReminderTimesMock, toggleNotifications: toggleNotificationsMock, isSaving: false, error: null,
    });
  }
  const press = async (role: 'switch' | 'button', name: string) => { await fireEvent.press(screen.getByRole(role, { name })); };

  it('ao reabrir, o horário desligado continua sendo o da manhã', async () => {
    mockSettings(['14:00', '20:00']);
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    expect(rows()).toEqual(['08:00 não', '14:00 sim', '20:00 sim']);
  });

  it('sem nenhum horário salvo e com os avisos ligados, não mostra horários ligados', async () => {
    mockSettings([]);
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    expect(rows()).toEqual(['08:00 não', '14:00 não', '20:00 não']);
  });

  it('cada mudança é salva na hora, sem botão', async () => {
    mockSettings(['08:00', '14:00', '20:00']);
    const { rerender } = await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    expect(screen.queryByRole('button', { name: /salvar/i })).toBeNull();

    updateReminderTimesMock.mockReturnValue(true);
    await press('switch', 'Ativar horário 1');
    expect(updateReminderTimesMock).toHaveBeenCalledWith(['14:00', '20:00']);
    mockSettings(['14:00', '20:00']);
    await rerender(<SettingsScreen />);
    expect(rows()).toEqual(['08:00 não', '14:00 sim', '20:00 sim']);
  });

  it('desligado e religado, o horário volta ao que a pessoa tinha escolhido', async () => {
    updateReminderTimesMock.mockReturnValue(true);
    mockSettings(['07:15', '14:00', '20:00']);
    const { rerender } = await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    await press('switch', 'Ativar horário 1');
    mockSettings(['14:00', '20:00']);
    await rerender(<SettingsScreen />);
    expect(rows()).toEqual(['07:15 não', '14:00 sim', '20:00 sim']);
    await press('switch', 'Ativar horário 1');
    expect(updateReminderTimesMock).toHaveBeenLastCalledWith(['07:15', '14:00', '20:00']);
  });

  it('escolha recusada: a tela continua mostrando o que está valendo', async () => {
    updateReminderTimesMock.mockReturnValue(false);
    mockSettings(['08:00']);
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    await press('switch', 'Ativar horário 1');
    expect(rows()).toEqual(['08:00 sim', '14:00 não', '20:00 não']);
  });

  it('acompanha a mudança feita em outro aparelho', async () => {
    updateReminderTimesMock.mockReturnValue(true);
    mockSettings(['08:00', '14:00', '20:00']);
    const { rerender } = await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    await press('switch', 'Ativar horário 2');
    mockSettings(['09:00', '14:00', '20:00']);
    await rerender(<SettingsScreen />);
    expect(rows()).toEqual(['09:00 sim', '14:00 sim', '20:00 sim']);
  });

  it('outra conta não herda a edição', async () => {
    mockSettings(['08:00', '14:00', '20:00'], true, { conta: 1 });
    const { rerender } = await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    await press('switch', 'Ativar horário 2');
    mockSettings(['07:00', '13:00', '19:00'], true, { conta: 2 });
    await rerender(<SettingsScreen />);
    expect(rows()).toEqual(['07:00 sim', '13:00 sim', '19:00 sim']);
  });
});

describe('SettingsScreen — avisar de novo', () => {
  const settings = { notificationsEnabled: true, reminderTimes: ['08:00'] };
  const toggleFollowUp = jest.fn();

  it('só aparece com os lembretes ligados', async () => {
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    expect(screen.queryByRole('switch', { name: 'Ativar o segundo aviso' })).toBeNull();
  });

  it('reflete e troca a escolha', async () => {
    useReminderSettings.mockReturnValue({ settings, hasFollowUp: true, toggleFollowUp, isSaving: false, error: null });
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    const toggle = screen.getByRole('switch', { name: 'Ativar o segundo aviso' });
    expect(toggle.props.accessibilityState?.checked).toBe(true);
    fireEvent.press(toggle);
    expect(toggleFollowUp).toHaveBeenCalledWith(false);
  });
});

describe('SettingsScreen — avisos na hora certa', () => {
  const name = 'Permitir avisos na hora certa';

  it('só oferece a permissão de alarmes com os lembretes ligados', async () => {
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    expect(screen.queryByRole('button', { name })).toBeNull();
  });

  it('abre a permissão e mostra a falha em português', async () => {
    useReminderSettings.mockReturnValue({
      settings: { notificationsEnabled: true, reminderTimes: ['08:00'] },
      updateReminderTimes: updateReminderTimesMock,
      toggleNotifications: toggleNotificationsMock,
      isSaving: false,
      error: null,
    });
    mockOpenExactAlarmSettings.mockRejectedValueOnce(new Error('Não foi possível abrir as configurações do aparelho.'));
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

    fireEvent.press(screen.getByRole('button', { name }));
    expect(await screen.findByText('Não foi possível abrir as configurações do aparelho.')).toBeTruthy();

    mockOpenExactAlarmSettings.mockResolvedValueOnce(undefined);
    fireEvent.press(screen.getByRole('button', { name }));
    await waitFor(() => expect(screen.queryByText('Não foi possível abrir as configurações do aparelho.')).toBeNull());
    expect(mockOpenExactAlarmSettings).toHaveBeenCalledTimes(2);
  });

  it('para de pedir quando a pessoa volta com a permissão dada', async () => {
    useReminderSettings.mockReturnValue({ settings: { notificationsEnabled: true, reminderTimes: ['08:00'] }, isSaving: false, error: null });
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    screen.getByRole('button', { name });

    mockCanDelay = false;
    await act(() => jest.mocked(AppState.addEventListener).mock.calls.forEach(([event, listener]) => { if (event === 'change') listener('active'); }));
    expect(screen.queryByRole('button', { name })).toBeNull();
    mockCanDelay = true;
  });
});

describe('SettingsScreen — atalho para reabrir o onboarding', () => {
  /**
   * Navegação direta: `router.push` (não `replace`, ao contrário da entrada automática em
   * `app/onboarding.tsx`) e sem qualquer chamada a `markOnboardingSeen` ou `useOnboardingGate` —
   * a marca de "já viu" já existe desde a primeira exibição, e este atalho não deve reescrevê-la.
   */
  it('navega para /onboarding ao tocar em "Como usar o app"', async () => {
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

    fireEvent.press(screen.getByRole('button', { name: 'Como usar o app' }));

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/onboarding');
  });
});

describe('SettingsScreen — card Privacidade', () => {
  it('mostra quando o usuário autorizou o tratamento dos dados', async () => {
    const acceptedAt = new Date(2026, 9, 2, 9, 30);
    usePrivacyConsent.mockReturnValue({ status: 'accepted', consent: { version: '2026-10-01', acceptedAt } });

    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

    expect(
      screen.getByText(
        `Você autorizou o tratamento dos seus dados de pressão arterial em ${formatShortDate(acceptedAt)}.`,
      ),
    ).toBeTruthy();
  });

  it('explica que revogar a autorização é excluir a conta', async () => {
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

    expect(screen.getByText(/Para revogar essa autorização, exclua sua conta/)).toBeTruthy();
  });

  it('abre a política de privacidade ao tocar em "Política de privacidade"', async () => {
    const openURLSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);

    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

    await fireEvent.press(screen.getByRole('link', { name: 'Abrir política de privacidade' }));

    expect(openURLSpy).toHaveBeenCalledWith(PRIVACY_POLICY_URL);
    openURLSpy.mockRestore();
  });
});

describe('SettingsScreen — exclusão de conta', () => {
  const uid = 'conta-de-teste';
  const sessionEpoch = { id: 1 };
  const getSessionEpoch = jest.fn();
  const successMessage = 'Suas medições, seu perfil e seus aparelhos registrados foram apagados do servidor. Sua conta de acesso foi excluída.';
  const failureMessage = 'Seus dados foram apagados do servidor. Não foi possível confirmar a exclusão da conta de acesso. Tente novamente.';

  beforeEach(() => {
    getSessionEpoch.mockReturnValue(sessionEpoch);
    useSession.mockReturnValue({ user: { uid }, signOut: jest.fn(), isLoading: false, sessionEpoch, getSessionEpoch });
  });

  async function confirmDeletion() {
    await fireEvent.press(screen.getByRole('button', { name: 'Excluir minha conta' }));
    expect(deleteAccount).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
    expect(deleteAccount).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Excluir definitivamente' }));
  }

  it('mostra a confirmação verdadeira mesmo quando Ajustes sai da árvore após cair a sessão', async () => {
    jest.mocked(deleteAccount).mockResolvedValue({ status: 'deleted' });
    const { rerender } = await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

    await confirmDeletion();
    expect(deleteAccount).toHaveBeenCalledTimes(1);
    expect(deleteAccount).toHaveBeenCalledWith(uid, false);
    useSession.mockReturnValue({ user: null, signOut: jest.fn(), isLoading: false });
    await rerender(<></>);

    expect(await screen.findByText('Conta excluída')).toBeVisible();
    expect(screen.getByText(successMessage)).toBeVisible();
  });

  it('mostra a falha do Auth e mantém a opção de retomar depois de sair de Ajustes', async () => {
    jest.mocked(deleteAccount).mockResolvedValue({ status: 'failed', message: failureMessage, canResume: true });
    const { rerender } = await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

    await confirmDeletion();
    await rerender(<></>);

    expect(await screen.findByText(failureMessage)).toBeVisible();
    expect(screen.queryByText(successMessage)).toBeNull();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeVisible();
  });

  it('sem resposta do servidor, diz que está demorando em vez de só pedir para aguardar', async () => {
    jest.useFakeTimers();
    try {
      jest.mocked(deleteAccount).mockReturnValue(new Promise(() => undefined));
      await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
      await confirmDeletion();
      expect(screen.getByText('Aguarde enquanto confirmamos a exclusão.')).toBeVisible();

      await act(() => jest.advanceTimersByTime(10_000));
      expect(screen.getByText(/Está demorando mais que o normal/)).toBeVisible();
    } finally {
      jest.useRealTimers();
    }
  });

  it('oferece retomar uma exclusão pendente após reiniciar o app, sem executar automaticamente', async () => {
    jest.mocked(watchPendingAccountDeletion).mockImplementationOnce((_uid, onPending) => {
      onPending();
      return () => undefined;
    });
    await render(<></>, { wrapper: AccountDeletionProvider });

    await fireEvent.press(await screen.findByRole('button', { name: 'Tentar novamente' }));
    expect(screen.getByText('Excluir minha conta?')).toBeVisible();
    expect(deleteAccount).not.toHaveBeenCalled();
  });

  it('descarta a confirmação destrutiva se o login substituir o objeto User do mesmo UID', async () => {
    const { rerender } = await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    await fireEvent.press(screen.getByRole('button', { name: 'Excluir minha conta' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByRole('button', { name: 'Excluir definitivamente' })).toBeVisible();

    useSession.mockReturnValue({ user: { uid }, signOut: jest.fn(), isLoading: false });
    await rerender(<SettingsScreen />);

    expect(screen.queryByRole('button', { name: 'Excluir definitivamente' })).toBeNull();
    expect(deleteAccount).not.toHaveBeenCalled();
  });

  it('recusa o clique se o Auth trocar de sessão antes de o React atualizar o diálogo', async () => {
    jest.mocked(deleteAccount).mockResolvedValue({ status: 'deleted' });
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });
    await fireEvent.press(screen.getByRole('button', { name: 'Excluir minha conta' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
    getSessionEpoch.mockReturnValue(null);

    await fireEvent.press(screen.getByRole('button', { name: 'Excluir definitivamente' }));
    expect(deleteAccount).not.toHaveBeenCalled();
  });

  it('oferece retomar quando outra janela inicia a exclusão após esta tela abrir', async () => {
    let notify: (() => void) | undefined;
    const unsubscribe = jest.fn();
    jest.mocked(watchPendingAccountDeletion).mockImplementationOnce((_uid, onPending) => {
      notify = onPending;
      return unsubscribe;
    });
    const { unmount } = await render(<></>, { wrapper: AccountDeletionProvider });

    expect(screen.queryByText('Exclusão pendente')).toBeNull();
    await act(() => notify?.());
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeVisible();
    expect(deleteAccount).not.toHaveBeenCalled();
    await unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('avisa que a conta foi excluída quando outro aparelho termina a exclusão', async () => {
    jest.useFakeTimers();
    try {
      jest.mocked(watchPendingAccountDeletion).mockImplementationOnce((_uid, onPending) => {
        onPending();
        return () => undefined;
      });
      jest.mocked(finishDeletionDoneElsewhere).mockResolvedValueOnce(false).mockResolvedValueOnce(true);
      await render(<></>, { wrapper: AccountDeletionProvider });
      expect(screen.getByText('Exclusão pendente')).toBeVisible();

      await act(() => jest.advanceTimersByTime(3_000));
      expect(await screen.findByText('Conta excluída')).toBeVisible();
      expect(screen.queryByText('Exclusão pendente')).toBeNull();
      expect(deleteAccount).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('só abre a confirmação do Google ao tocar no botão, sem mostrar sucesso antes do Auth', async () => {
    jest.mocked(deleteAccount)
      .mockResolvedValueOnce({ status: 'requires-recent-login', message: 'Confirme sua identidade com o Google.' })
      .mockResolvedValueOnce({ status: 'deleted' });
    await render(<SettingsScreen />, { wrapper: AccountDeletionProvider });

    await confirmDeletion();
    expect(screen.queryByText(successMessage)).toBeNull();
    await fireEvent.press(await screen.findByRole('button', { name: 'Confirmar com Google' }));

    expect(deleteAccount).toHaveBeenNthCalledWith(2, uid, true);
    expect(await screen.findByText(successMessage)).toBeVisible();
  });
});
