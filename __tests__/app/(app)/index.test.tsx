import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

// Fora de src/ (não elegível para o alias @/) — aponta para o arquivo de rota real em
// app/(app)/index.tsx. Este teste vive em __tests__/ (fora da árvore que o Expo Router varre)
// porque um .test.tsx dentro de app/(app)/ vira rota de verdade e aparece como item extra na
// barra de abas — mesmo motivo de history.test.tsx e settings.test.tsx.
import RecordScreen from '../../../app/(app)/index';

jest.mock('@/features/auth/useSession', () => ({ useSession: () => ({ user: { uid: 'conta-sintetica' }, sessionEpoch: null }) }));

let mockIsFocused = true;
jest.mock('expo-router', () => ({
  useIsFocused: () => mockIsFocused,
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ setParams: jest.fn() }),
}));

// Jest não aplica a guarda do Metro. Use a entrada vazia do bundle padrão neste teste do manual.
jest.mock('@/screens/VoiceEntry', () => jest.requireActual('@/screens/VoiceEntry.tsx'));

jest.mock('@/features/readings/useLastReading', () => ({
  useLastReading: jest.fn(),
}));

jest.mock('@/features/readings/useDailyCount', () => ({ useDailyCount: () => null }));
const mockReminders = {
  areRemindersBlocked: false, allowReminders: jest.fn(async () => undefined),
  settings: null as { notificationsEnabled: boolean; reminderTimes: string[] } | null,
  toggleNotifications: jest.fn(async () => true), isSaving: false, error: null as string | null,
};
jest.mock('@/features/reminders/useReminderSettings', () => ({ useReminderSettings: () => mockReminders }));
jest.mock('@/features/reminders/useSkipCoveredReminder', () => ({ useSkipCoveredReminder: () => undefined }));

jest.mock('@/features/readings/useReadingForm', () => ({
  useReadingForm: jest.fn(),
}));

const mockUpdateReading = jest.fn<Promise<boolean>, [string, unknown]>();

// useReadingForm continua mockado — o que se testa aqui é a ORQUESTRAÇÃO da tela (comentário mais
// abaixo). useSecondMeasurementFlow, porém, roda REAL, e agora chama useUpdateReading por baixo
// (para persistir a média da segunda medição) — que, por sua vez, puxa useSession e todo o SDK do
// Firebase. Mocked no nível do hook de escrita, mesmo padrão já usado em edit-reading.test.tsx.
jest.mock('@/features/readings/readings.repo', () => ({}));
jest.mock('@/features/readings/useUpdateReading', () => ({
  useUpdateReading: () => ({ updateReading: mockUpdateReading, isSaving: false, error: null }),
}));

const { useLastReading } = jest.requireMock('@/features/readings/useLastReading') as {
  useLastReading: jest.Mock;
};
const { useReadingForm } = jest.requireMock('@/features/readings/useReadingForm') as {
  useReadingForm: jest.Mock;
};

const setNoteMock = jest.fn();
const submitMock = jest.fn<Promise<{ success: boolean; readingId: string | null; measuredAt: Date }>, []>();

function buildForm(overrides: Record<string, unknown> = {}) {
  return {
    systolic: '120',
    diastolic: '80',
    pulse: '',
    note: '',
    measuredAt: new Date(2026, 7, 14, 8, 0, 0),
    setSystolic: jest.fn(),
    setDiastolic: jest.fn(),
    setPulse: jest.fn(),
    setNote: setNoteMock,
    setMeasuredAt: jest.fn(),
    fieldErrors: { systolic: null, diastolic: null, pulse: null, note: null },
    previewCategory: null,
    canSubmit: true,
    submit: submitMock,
    isSaving: false,
    submitError: null,
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockIsFocused = true;

  useLastReading.mockReturnValue({ lastReading: null, isLoading: false });
  useReadingForm.mockReturnValue(buildForm());
  mockUpdateReading.mockResolvedValue(true);
});

describe('RecordScreen — página recarregada no meio da digitação', () => {
  it('pede os campos desta conta e avisa quando eles voltaram, com o pulso à vista', async () => {
    useReadingForm.mockReturnValue(buildForm({ pulse: '70', isRestored: true }));
    await render(<RecordScreen />);
    expect(useReadingForm).toHaveBeenCalledWith(undefined, 'conta-sintetica');
    expect(screen.getByText(/Os campos estão como você deixou/)).toBeTruthy();
    expect(screen.getByLabelText('Pulso')).toBeTruthy();
  });

  it('sem nada recuperado, não mostra aviso', async () => {
    await render(<RecordScreen />);
    expect(screen.queryByText(/Os campos estão como você deixou/)).toBeNull();
  });
});

describe('RecordScreen — campo de observação', () => {
  it('esconde pulso e observação até o usuário tocar em "Pulso e observação", e esconde de novo ao tocar outra vez', async () => {
    await render(<RecordScreen />);

    expect(screen.queryByLabelText('Observação')).toBeNull();

    // fireEvent.press é assíncrono nesta versão do RTL — sem o await, a asserção seguinte roda
    // antes do re-render que a revelação do campo dispara.
    const disclosure = screen.getByLabelText('Pulso e observação');
    await fireEvent.press(disclosure);

    expect(screen.getByLabelText('Observação')).toBeTruthy();

    // O mesmo controle que abriu também fecha — accordion de verdade, não uma revelação de mão
    // única sem jeito de voltar atrás.
    await fireEvent.press(disclosure);

    expect(screen.queryByLabelText('Observação')).toBeNull();
  });

  it('mantém a seta visível com o bloco aberto', async () => {
    await render(<RecordScreen />);
    const disclosure = screen.getByLabelText('Pulso e observação');
    await fireEvent.press(disclosure);

    // No Android, girar o próprio desenho o tira da área do ícone, e a seta some.
    const drawing = disclosure.queryAll(({ type }) => type.startsWith('RNSVG'));
    expect(drawing.length).toBeGreaterThan(0);
    expect(drawing.filter(({ props }) => props.matrix && props.matrix[0] !== 1)).toEqual([]);
    expect(JSON.stringify(disclosure.toJSON())).toContain('180deg');
  });

  it('repassa o texto digitado para setNote do formulário', async () => {
    await render(<RecordScreen />);

    await fireEvent.press(screen.getByLabelText('Pulso e observação'));
    fireEvent.changeText(screen.getByLabelText('Observação'), 'Medi após caminhada.');

    expect(setNoteMock).toHaveBeenCalledWith('Medi após caminhada.');
  });

  it('mostra a mensagem de erro amigável quando a observação excede o limite', async () => {
    useReadingForm.mockReturnValue(
      buildForm({
        note: 'a'.repeat(281),
        fieldErrors: { systolic: null, diastolic: null, pulse: null, note: 'A observação deve ter no máximo 280 caracteres.' },
        canSubmit: false,
      }),
    );

    await render(<RecordScreen />);

    expect(screen.getByText('A observação deve ter no máximo 280 caracteres.')).toBeTruthy();
  });

  it('desabilita o botão Salvar quando canSubmit é false por causa da observação', async () => {
    useReadingForm.mockReturnValue(
      buildForm({
        canSubmit: false,
        fieldErrors: { systolic: null, diastolic: null, pulse: null, note: 'A observação deve ter no máximo 280 caracteres.' },
      }),
    );

    await render(<RecordScreen />);

    const button = screen.getByRole('button', { name: 'Salvar medição' });
    expect(button.props.accessibilityState?.disabled).toBe(true);
  });
});

/**
 * Fluxo completo da sugestão de segunda medição (protocolo AHA). `useReadingForm` continua
 * mockado — o que se testa aqui é a ORQUESTRAÇÃO da tela: o retrato dos campos antes do submit,
 * a máquina de estados real de `useSecondMeasurementFlow` e o card certo em cada etapa.
 */
describe('RecordScreen — sugestão de segunda medição', () => {
  beforeEach(() => {
    submitMock.mockResolvedValue({ success: true, readingId: 'reading-1', measuredAt: new Date(2026, 7, 14, 8) });
  });

  it('não mostra nada sobre segunda medição antes de salvar a primeira', async () => {
    await render(<RecordScreen />);

    expect(screen.queryByText('Quer confirmar com uma segunda medição?')).toBeNull();
  });

  it('percorre offer → measuring → summary → idle, com a segunda medição vinda do pop-up', async () => {
    await render(<RecordScreen />);

    // 1ª medição (120/80, sem pulso), pelo formulário grande de sempre: o card de sugestão
    // aparece com o contador cheio.
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar medição' }));

    expect(screen.getByText('Quer confirmar com uma segunda medição?')).toBeTruthy();
    expect(screen.getByText('Sugestão: aguarde mais 60s')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Medir novamente' }));

    // A 2ª medição NÃO reaproveita mais o formulário grande: ela é digitada no pop-up, que pede
    // só os números.
    expect(screen.getByText('Segunda medição')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Salvar segunda medição' })).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Sistólica'), '130');
    await fireEvent.changeText(screen.getByLabelText('Diastólica'), '90');

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar segunda medição' }));

    // A média de 120/80 e 130/90 é 125/85 — e ela ATUALIZA o documento da primeira medição
    // (reading-1), em vez de criar um segundo registro.
    expect(mockUpdateReading).toHaveBeenCalledTimes(1);
    expect(mockUpdateReading).toHaveBeenCalledWith(
      'reading-1',
      expect.objectContaining({ systolic: '125', diastolic: '85' }),
    );

    expect(screen.getByText('Média das duas medições')).toBeTruthy();
    expect(screen.getByText('125/\u200B85')).toBeTruthy();
    expect(screen.getByText('A média foi salva no seu histórico, junto com as duas medições.')).toBeTruthy();

    // 'summary' também é pop-up: o formulário de fundo continua escondido do leitor de tela
    // (CLAUDE.md §4.7), não só nos dois estados anteriores.
    expect(screen.queryByRole('button', { name: 'Salvar medição' })).toBeNull();

    // Concluir devolve a tela ao estado comum de registro.
    await fireEvent.press(screen.getByRole('button', { name: 'Concluir' }));

    expect(screen.queryByText('Média das duas medições')).toBeNull();
    expect(screen.queryByText('Quer confirmar com uma segunda medição?')).toBeNull();
    expect(screen.getByRole('button', { name: 'Salvar medição' })).toBeTruthy();
  });

  /** Falhar ao gravar a média mantém o pop-up aberto, com o que já foi digitado e o erro à vista. */
  it('mantém o pop-up aberto quando a gravação da média falha', async () => {
    mockUpdateReading.mockResolvedValue(false);

    await render(<RecordScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar medição' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Medir novamente' }));

    await fireEvent.changeText(screen.getByLabelText('Sistólica'), '130');
    await fireEvent.changeText(screen.getByLabelText('Diastólica'), '90');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar segunda medição' }));

    expect(screen.queryByText('Média das duas medições')).toBeNull();
    expect(screen.getByRole('button', { name: 'Salvar segunda medição' })).toBeTruthy();
    expect(screen.getByLabelText('Sistólica').props.value).toBe('130');
  });

  it('dispensar a sugestão volta a tela ao estado comum, sem descartar o que já foi salvo', async () => {
    await render(<RecordScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar medição' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Não, obrigado' }));

    expect(screen.queryByText('Quer confirmar com uma segunda medição?')).toBeNull();
    // A medição em si já foi para o repositório — dispensar só descarta o estado da sessão.
    expect(submitMock).toHaveBeenCalledTimes(1);
  });

  /**
   * CLAUDE.md §4.7: com um pop-up cobrindo a tela, o formulário atrás do scrim continua montado e
   * navegável por gestos — quem usa leitor de tela sairia do pop-up sem perceber. Vale para o
   * convite ('offer'), não só para o pop-up que repete os rótulos dos campos ('measuring').
   */
  it('esconde o formulário de fundo do leitor de tela enquanto o convite (offer) está aberto', async () => {
    await render(<RecordScreen />);

    expect(screen.getByRole('button', { name: 'Salvar medição' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar medição' }));

    expect(screen.getByText('Quer confirmar com uma segunda medição?')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Salvar medição' })).toBeNull();

    // Dispensar devolve o formulário ao leitor de tela — o esconde-esconde não é de mão única.
    await fireEvent.press(screen.getByRole('button', { name: 'Não, obrigado' }));

    expect(screen.getByRole('button', { name: 'Salvar medição' })).toBeTruthy();
  });

  it('não cobre outra aba com o convite: ele espera a volta a Registrar', async () => {
    const { rerender } = await render(<RecordScreen />);
    mockIsFocused = false;
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar medição' }));
    expect(screen.queryByText('Quer confirmar com uma segunda medição?')).toBeNull();

    mockIsFocused = true;
    await rerender(<RecordScreen />);
    expect(screen.getByText('Quer confirmar com uma segunda medição?')).toBeTruthy();
  });

  it('não sugere segunda medição quando o salvamento falha', async () => {
    submitMock.mockResolvedValue({ success: false, readingId: null, measuredAt: new Date(2026, 7, 14, 8) });

    await render(<RecordScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar medição' }));

    expect(screen.queryByText('Quer confirmar com uma segunda medição?')).toBeNull();
  });
});

describe('RecordScreen — convite para ligar os lembretes', () => {
  const NEVER_CHOSEN = { notificationsEnabled: false, reminderTimes: [] };
  const OFFER = /^Quer um aviso na hora de medir\? Os lembretes tocam às 08:00, 14:00 e 20:00/;

  beforeEach(async () => {
    await AsyncStorage.clear();
    mockReminders.settings = NEVER_CHOSEN;
    useLastReading.mockReturnValue({ lastReading: { id: 'a', systolic: 120, diastolic: 80, pulse: null, measuredAt: new Date(2026, 7, 14, 8) }, isLoading: false });
  });
  afterEach(() => {
    mockReminders.settings = null;
    mockReminders.error = null;
  });

  it('depois da primeira medição, liga os três horários com um toque', async () => {
    await render(<RecordScreen />);
    await screen.findByText(OFFER);
    fireEvent.press(screen.getByRole('button', { name: 'Ligar lembretes' }));
    expect(mockReminders.toggleNotifications).toHaveBeenCalledWith(true, ['08:00', '14:00', '20:00']);
  });

  it('explica se a permissão for negada, e "Agora não" encerra o convite de vez', async () => {
    mockReminders.error = 'Permita as notificações de lembrete nas configurações do aparelho.';
    const { unmount } = await render(<RecordScreen />);
    await screen.findByText(OFFER);
    // Um erro anterior, de Ajustes, não é resposta a este convite.
    expect(screen.queryByText(mockReminders.error)).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Ligar lembretes' }));
    await screen.findByText(mockReminders.error);

    fireEvent.press(screen.getByRole('button', { name: 'Agora não' }));
    await waitFor(() => expect(screen.queryByText(OFFER)).toBeNull());
    await unmount();
    await render(<RecordScreen />);
    await screen.findByText(/^O Aferi registra suas medições/);
    expect(screen.queryByText(OFFER)).toBeNull();
  });

  it.each([
    ['quem ainda não mediu', () => { useLastReading.mockReturnValue({ lastReading: null, isLoading: false }); }],
    ['quem já desligou os lembretes', () => { mockReminders.settings = { notificationsEnabled: false, reminderTimes: ['08:00'] }; }],
    ['quem já os tem ligados', () => { mockReminders.settings = { notificationsEnabled: true, reminderTimes: ['08:00'] }; }],
    ['quem ainda espera as preferências', () => { mockReminders.settings = null; }],
  ])('não convida %s', async (_who, arrange) => {
    arrange();
    await render(<RecordScreen />);
    await screen.findByText(/^O Aferi registra suas medições/);
    expect(screen.queryByText(OFFER)).toBeNull();
  });
});

describe('RecordScreen — lembretes bloqueados no aparelho', () => {
  const MESSAGE = /^Seus lembretes não vão tocar/;
  afterEach(() => { mockReminders.areRemindersBlocked = false; });

  it('sem bloqueio, não ocupa a tela', async () => {
    await render(<RecordScreen />);
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it('avisa, oferece permitir e explica se não conseguir abrir as configurações', async () => {
    mockReminders.areRemindersBlocked = true;
    await render(<RecordScreen />);
    screen.getByText(MESSAGE);
    mockReminders.allowReminders.mockRejectedValueOnce(new Error('Não foi possível abrir as configurações do aparelho.'));
    fireEvent.press(screen.getByRole('button', { name: 'Permitir notificações' }));
    await screen.findByText('Não foi possível abrir as configurações do aparelho.');
  });
});

describe('RecordScreen — teclado do registro manual', () => {
  it('com o celular deitado, não troca o formulário pelo editor de tela cheia do Android', async () => {
    await render(<RecordScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Pulso e observação' }));
    for (const label of ['Sistólica', 'Diastólica', 'Pulso', 'Observação']) {
      expect(screen.getByLabelText(label).props.disableFullscreenUI).toBe(true);
    }
  });

  it('oferece "próximo" na sistólica e "concluído" na diastólica (ou "próximo" com o pulso aberto)', async () => {
    await render(<RecordScreen />);
    expect(screen.getByLabelText('Sistólica').props.returnKeyType).toBe('next');
    expect(screen.getByLabelText('Diastólica').props.returnKeyType).toBe('done');
    await fireEvent(screen.getByLabelText('Sistólica'), 'submitEditing');
    await fireEvent.press(screen.getByRole('button', { name: 'Pulso e observação' }));
    expect(screen.getByLabelText('Diastólica').props.returnKeyType).toBe('next');
    await fireEvent(screen.getByLabelText('Diastólica'), 'submitEditing');
    expect(screen.getByLabelText('Pulso')).toBeTruthy();
  });
});
