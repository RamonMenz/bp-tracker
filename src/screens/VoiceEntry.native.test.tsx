import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { requireOptionalNativeModule } from 'expo';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { DateTimeField } from '@/components/ui/DateTimeField';
import { ReadingSyncFeedback } from '@/components/bp/ReadingSyncFeedback';
import type { UseSessionResult } from '@/features/auth/useSession';
import { ConsentGateContext } from '@/features/privacy/useConsentGate';
import { useReadingSyncStatus } from '@/features/readings/reading-sync-status';
import { addReading, type ReadingWrite } from '@/features/readings/readings.repo';

import { auditAccessibility } from '../../test-mocks/audit-accessibility';
import { VoiceEntry } from './VoiceEntry.native';

const mockExpoExtra: { androidVoiceEnabled?: boolean; webVoiceEnabled?: boolean } = {};
let mockSession: UseSessionResult;
let mockEpoch: UseSessionResult['sessionEpoch'];
let mockIsFocused: boolean;
const mockLoadCapability = jest.fn();
const mockLoadRegistration = jest.fn();

jest.mock('expo', () => ({ ...jest.requireActual('expo'), requireOptionalNativeModule: jest.fn() }));
jest.mock('expo-constants', () => ({ expoConfig: { get extra() { return mockExpoExtra; } } }));
jest.mock('expo-router', () => ({ useIsFocused: () => mockIsFocused }));
jest.mock('@/features/auth/useSession', () => ({ useSession: () => mockSession }));
jest.mock('@/features/auth/auth.repo', () => ({ subscribePrivacyConsent: jest.fn() }));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
jest.mock('@/features/readings/readings.repo', () => ({ addReading: jest.fn() }));
jest.mock('@/components/ui/DateTimeField', () => ({ DateTimeField: jest.fn(() => null) }));
// Jest CommonJS substitui apenas o import assíncrono. Adaptador, sessão e revisão são reais.
jest.mock('./loadAndroidVoice', () => ({
  loadAndroidVoiceCapability: async () => {
    mockLoadCapability();
    return jest.requireActual('@/services/recognition/voice-android.native');
  },
  loadAndroidVoiceRegistration: async () => {
    mockLoadRegistration();
    return jest.requireActual('./AndroidVoiceRegistration');
  },
}));

const VERIFY = 'Verificar voz local';
const ENTRY = 'Registrar por voz';
const PENDING = 'Pendente de sincronização';
const CONFIRM = 'Confirmar e salvar medição';
const INTERRUPTED = 'Tentativa de voz interrompida. Tente novamente ou use o registro manual.';
const READY = { code: 'ready' };
const FINAL = {
  kind: 'transcript-hypotheses', final: true, locale: 'pt-BR', capturedAtMs: 1793001600000,
  hypotheses: ['doze por oito, pulso setenta e dois', '12 por 8, pulso 72'],
  confidence: 0.99,
};
const onSaved = jest.fn();
const mockAdd = jest.mocked(addReading);
const appStateListeners = new Set<{ event: string; listener: (state: AppStateStatus) => void }>();
let sendStatus: (event: unknown) => void;
let deliver: (result: unknown) => void;

const simulatedNativeVoice = {
  checkLocalLanguage: jest.fn<Promise<unknown>, [number]>(),
  availability: jest.fn(async () => READY),
  requestMicrophonePermission: jest.fn<Promise<boolean>, []>(),
  prepare: jest.fn<Promise<unknown>, [number]>(),
  start: jest.fn(),
  startWithHypotheses: jest.fn((id: number) => new Promise(resolve => {
    deliver = resolve;
    sendStatus({ attemptId: id, status: 'listening' });
  })),
  finish: jest.fn(async () => true),
  cancel: jest.fn(async () => true),
  addListener: jest.fn((_event: string, listener: typeof sendStatus) => {
    sendStatus = listener;
    return { remove: jest.fn() };
  }),
};

function signInAs(uid: string, id: number) {
  mockEpoch = { id };
  mockSession = {
    user: { uid } as UseSessionResult['user'], sessionEpoch: mockEpoch, getSessionEpoch: () => mockEpoch,
    isLoading: false, signIn: jest.fn(), signOut: jest.fn(),
  };
}

function SyncFeedback() {
  return <ReadingSyncFeedback status={useReadingSyncStatus(mockSession.sessionEpoch)} />;
}

function view(hasConsent = true) {
  return <ConsentGateContext.Provider value={{ hasConsent, getHasConsent: () => hasConsent }}>
    <SyncFeedback />
    <VoiceEntry onSaved={onSaved} />
  </ConsentGateContext.Provider>;
}

function press(name: string) {
  return fireEvent.press(screen.getByRole('button', { name }));
}

async function openVoice() {
  await press(VERIFY);
  await fireEvent.press(await screen.findByRole('button', { name: ENTRY }));
  return screen.findByRole('button', { name: 'Começar a falar' });
}

async function startVoice() {
  await fireEvent.press(await openVoice());
  await screen.findByRole('button', { name: 'Terminar fala' });
}

async function finishWith(result: unknown = FINAL) {
  await act(() => deliver(result));
}

function appState(event: 'blur' | 'change', state: AppStateStatus = 'active') {
  return act(() => {
    for (const entry of appStateListeners) {
      if (entry.event === event) entry.listener(state);
    }
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  appStateListeners.clear();
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(AppState, 'addEventListener').mockImplementation((event, listener) => {
    const entry = { event, listener };
    appStateListeners.add(entry);
    return { remove: () => { appStateListeners.delete(entry); } };
  });
  mockExpoExtra.androidVoiceEnabled = true;
  delete mockExpoExtra.webVoiceEnabled;
  mockIsFocused = true;
  signInAs('alice-sintetica', 1);
  jest.mocked(requireOptionalNativeModule).mockReturnValue(simulatedNativeVoice);
  simulatedNativeVoice.checkLocalLanguage.mockResolvedValue(READY);
  simulatedNativeVoice.requestMicrophonePermission.mockResolvedValue(true);
  simulatedNativeVoice.prepare.mockResolvedValue(READY);
  mockAdd.mockResolvedValue({ readingId: 'leitura-sintetica', status: 'synchronized' });
});

afterEach(() => jest.restoreAllMocks());

describe('V3 Android · módulo reconhecedor SIMULADO', () => {
  it('flag Android ausente ou sem consentimento deixa a entrada e as importações desligadas', async () => {
    delete mockExpoExtra.androidVoiceEnabled;
    mockExpoExtra.webVoiceEnabled = true;
    const { rerender } = await render(view());
    expect(screen.queryByRole('button', { name: VERIFY })).toBeNull();
    mockExpoExtra.androidVoiceEnabled = true;
    await rerender(view(false));
    expect(screen.queryByRole('button', { name: VERIFY })).toBeNull();
    expect(mockLoadCapability).not.toHaveBeenCalled();
    expect(mockLoadRegistration).not.toHaveBeenCalled();
    expect(requireOptionalNativeModule).not.toHaveBeenCalled();
  });

  it.each(['language-unverified', 'model-missing', 'local-unavailable', 'unsupported'])('mantém o manual com capacidade %s', async code => {
    simulatedNativeVoice.checkLocalLanguage.mockResolvedValue({ code });
    if (code === 'unsupported') jest.mocked(requireOptionalNativeModule).mockReturnValue(null);
    await render(view());
    await press(VERIFY);
    expect(await screen.findByRole('alert')).toHaveTextContent(/Use o registro manual\./);
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();
    expect(mockLoadRegistration).not.toHaveBeenCalled();
    expect(simulatedNativeVoice.requestMicrophonePermission).not.toHaveBeenCalled();
    expect(simulatedNativeVoice.startWithHypotheses).not.toHaveBeenCalled();
  });

  it('verifica uma vez sob demanda e só pede microfone em Começar a falar', async () => {
    let resolve!: (value: unknown) => void;
    simulatedNativeVoice.checkLocalLanguage.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
    await render(view());
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();
    expect(requireOptionalNativeModule).not.toHaveBeenCalled();
    const verify = screen.getByRole('button', { name: VERIFY });
    await fireEvent.press(verify);
    await fireEvent.press(verify);
    expect(mockLoadCapability).toHaveBeenCalledTimes(1);
    expect(simulatedNativeVoice.checkLocalLanguage).toHaveBeenCalledTimes(1);
    expect(simulatedNativeVoice.checkLocalLanguage).toHaveBeenCalledWith(expect.any(Number));
    expect(mockLoadRegistration).not.toHaveBeenCalled();
    await act(() => resolve(READY));
    await press(ENTRY);
    expect(await screen.findByRole('button', { name: 'Começar a falar' })).toBeOnTheScreen();
    expect(mockLoadRegistration).toHaveBeenCalledTimes(1);
    expect(simulatedNativeVoice.requestMicrophonePermission).not.toHaveBeenCalled();
    expect(simulatedNativeVoice.startWithHypotheses).not.toHaveBeenCalled();
  });

  it('descarta a verificação tardia ao trocar de conta', async () => {
    let resolve!: (value: unknown) => void;
    simulatedNativeVoice.checkLocalLanguage.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
    const { rerender } = await render(view());
    await press(VERIFY);
    const [id] = simulatedNativeVoice.checkLocalLanguage.mock.calls[0];
    signInAs('bob-sintetico', 2);
    await rerender(view());
    await act(() => resolve(READY));
    expect(simulatedNativeVoice.cancel).toHaveBeenCalledWith(id);
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();
    expect(simulatedNativeVoice.requestMicrophonePermission).not.toHaveBeenCalled();
  });

  it('edita, confirma uma vez e entrega a medição antes do ACK', async () => {
    let queue!: (write: ReadingWrite) => void;
    let grant!: (allowed: boolean) => void;
    mockAdd.mockImplementationOnce(() => new Promise(resolve => { queue = resolve; }));
    simulatedNativeVoice.requestMicrophonePermission.mockImplementationOnce(() => new Promise(resolve => { grant = resolve; }));
    await render(view());
    const start = await openVoice();
    expect(screen.getByText('Voz (homologação)')).toBeOnTheScreen();
    await fireEvent.press(start);
    await fireEvent.press(start);
    await appState('blur'); // Desfoque produzido pelo próprio diálogo de permissão.
    await act(() => grant(true));
    const finish = await screen.findByRole('button', { name: 'Terminar fala' });
    // Outro botão, e não o mesmo com texto novo: um dedo que já estava ali não aciona o que tomou o lugar.
    expect(finish).not.toBe(start);
    await fireEvent.press(finish);
    await fireEvent.press(finish);
    expect(simulatedNativeVoice.requestMicrophonePermission).toHaveBeenCalledTimes(1);
    expect(simulatedNativeVoice.prepare).toHaveBeenCalledTimes(1);
    expect(simulatedNativeVoice.startWithHypotheses).toHaveBeenCalledTimes(1);
    expect(simulatedNativeVoice.start).not.toHaveBeenCalled();
    expect(simulatedNativeVoice.finish).toHaveBeenCalledTimes(1);
    await finishWith();
    expect(mockAdd).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Sistólica').props.value).toBe('120');
    expect(screen.getByLabelText('Observação').props.value).toBe('');
    expect(screen.queryByText(FINAL.hypotheses[0])).toBeNull();
    expect(auditAccessibility(screen)).toEqual([]);
    await fireEvent.changeText(screen.getByLabelText('Sistólica'), '135');
    const confirm = screen.getByRole('button', { name: CONFIRM });
    await fireEvent.press(confirm);
    await fireEvent.press(confirm);
    expect(mockAdd).toHaveBeenCalledTimes(1);
    expect(mockAdd).toHaveBeenCalledWith('alice-sintetica', {
      systolic: 135, diastolic: 80, pulse: 72, note: null, measuredAt: new Date(FINAL.capturedAtMs),
      source: 'voice', sessionReadings: null,
    });
    expect(onSaved).not.toHaveBeenCalled();
    let acknowledge!: () => void;
    const sync = new Promise<void>(resolve => { acknowledge = resolve; });
    await act(() => queue({ readingId: 'leitura-sintetica', status: 'pending', sync }));
    expect(screen.getByText('Pendente de sincronização')).toBeOnTheScreen();
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 'leitura-sintetica', systolic: 135 }));
    await act(() => acknowledge());
    expect(screen.queryByText('Pendente de sincronização')).toBeNull();
    expect(screen.getByText('Medição sincronizada')).toBeOnTheScreen();
  });

  it('cancelar a captura fecha o microfone e ignora resposta tardia', async () => {
    await render(view());
    await startVoice();
    const [id] = simulatedNativeVoice.startWithHypotheses.mock.calls[0];
    await press('Cancelar');
    await finishWith();
    expect(simulatedNativeVoice.cancel).toHaveBeenCalledTimes(1);
    expect(simulatedNativeVoice.cancel).toHaveBeenCalledWith(id);
    expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it.each(['cancelamento', 'janela sem foco'])('descarta a revisão em caso de %s', async reason => {
    await render(view());
    await startVoice();
    await finishWith();
    expect(await screen.findByRole('button', { name: CONFIRM })).toBeEnabled();
    if (reason === 'cancelamento') await press('Cancelar');
    else {
      await appState('blur');
      expect(screen.getByText(INTERRUPTED)).toBeOnTheScreen();
    }
    expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('permite editar o horário durante o diálogo local da revisão', async () => {
    await render(view());
    await startVoice();
    await finishWith();
    await fireEvent.press(screen.getByRole('button', { name: /^Hora:/ }));
    const picker = jest.mocked(DateTimeField).mock.lastCall![0];
    expect(picker.mode).toBe('time');
    await appState('blur');
    const measuredAt = new Date(FINAL.capturedAtMs - 60000);
    await act(() => { picker.onChange(measuredAt); picker.onClose(); });
    expect(mockAdd).not.toHaveBeenCalled();
    await press(CONFIRM);
    expect(mockAdd).toHaveBeenCalledWith('alice-sintetica', expect.objectContaining({ measuredAt }));
  });

  it.each([['silêncio', { code: 'no-result' }], ['falha', { code: 'engine-failed', message: FINAL.hypotheses[0] }],
    ['parcial', { ...FINAL, final: false }], ['interrupção de áudio', { code: 'interrupted' }],
  ])('descarta %s sem revisão ou escrita', async (_reason, result) => {
    await render(view());
    await startVoice();
    await finishWith(result);
    expect(await screen.findByRole('alert')).not.toHaveTextContent(/doze por oito, pulso setenta e dois/);
    expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it.each([['', 'doze por oito'], ['doze por oito', 'treze por nove']])(
    'recusa hipóteses divergentes no produto (%#)', async (...hypotheses) => {
      await render(view());
      await startVoice();
      await finishWith({ ...FINAL, hypotheses });
      expect(await screen.findByRole('alert')).toHaveTextContent(/hipóteses diferentes/);
      expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull();
      expect(mockAdd).not.toHaveBeenCalled();
    },
  );

  it.each([['oitenta por cento e vinte', '80/120'], ['oito por doze', '8 por 12']])(
    'F8: revisa hipóteses concordantes na ordem reconhecida e bloqueia a confirmação (%#)', async (...hypotheses) => {
      await render(view());
      await startVoice();
      await finishWith({ ...FINAL, hypotheses });

      expect(screen.getByLabelText('Sistólica')).toHaveDisplayValue('80');
      expect(screen.getByLabelText('Diastólica')).toHaveDisplayValue('120');
      expect(screen.getByText('A sistólica deve ser maior que a diastólica.')).toBeOnTheScreen();
      const confirm = screen.getByRole('button', { name: CONFIRM });
      expect(confirm).toBeDisabled();
      await fireEvent.press(confirm);
      expect(mockAdd).not.toHaveBeenCalled();
    },
  );

  it('preserva a tela se o diálogo de permissão colocar o app em background', async () => {
    let grant!: (value: boolean) => void;
    simulatedNativeVoice.requestMicrophonePermission.mockImplementationOnce(() => new Promise(resolve => { grant = resolve; }));
    await render(view());
    await fireEvent.press(await openVoice());
    await screen.findByText('Aguardando permissão de microfone…');
    await appState('change', 'background');
    await act(() => grant(true));
    await appState('change', 'active');
    expect(simulatedNativeVoice.prepare).not.toHaveBeenCalled();
    expect(simulatedNativeVoice.startWithHypotheses).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: VERIFY })).toBeNull();

    await fireEvent.press(await screen.findByRole('button', { name: 'Falar novamente' }));
    await screen.findByRole('button', { name: 'Terminar fala' });
    expect(simulatedNativeVoice.checkLocalLanguage).toHaveBeenCalledTimes(1);
    expect(simulatedNativeVoice.startWithHypotheses).toHaveBeenCalledTimes(1);
    await press('Cancelar');
  });

  it('oferece permissão explícita se o serviço a exigir para verificar o idioma', async () => {
    simulatedNativeVoice.checkLocalLanguage.mockResolvedValue({ code: 'permission-required' });
    simulatedNativeVoice.prepare.mockResolvedValue({ code: 'model-missing' });
    await render(view());
    const start = await openVoice();
    expect(simulatedNativeVoice.requestMicrophonePermission).not.toHaveBeenCalled();
    await fireEvent.press(start);
    expect(await screen.findByRole('alert')).toHaveTextContent(/Pacote pt-BR local ausente/);
    expect(simulatedNativeVoice.requestMicrophonePermission).toHaveBeenCalledTimes(1);
    expect(simulatedNativeVoice.prepare).toHaveBeenCalledTimes(1);
    expect(simulatedNativeVoice.startWithHypotheses).not.toHaveBeenCalled();
  });

  it('mantém a mensagem de permissão negada mesmo com perda de foco pelo diálogo', async () => {
    let grant!: (value: boolean) => void;
    let close!: (released: boolean) => void;
    simulatedNativeVoice.requestMicrophonePermission.mockImplementationOnce(() => new Promise(resolve => { grant = resolve; }));
    simulatedNativeVoice.cancel.mockImplementationOnce(() => new Promise(resolve => { close = resolve; }));
    await render(view());
    await fireEvent.press(await openVoice());
    await screen.findByText('Aguardando permissão de microfone…');
    await appState('change', 'background');
    await act(() => grant(false));
    await appState('change', 'active');
    await appState('blur');
    await act(() => close(true));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Permissão de microfone negada\./);
    expect(screen.queryByText(INTERRUPTED)).toBeNull();
    expect(simulatedNativeVoice.requestMicrophonePermission).toHaveBeenCalledTimes(1);
    expect(simulatedNativeVoice.prepare).not.toHaveBeenCalled();
    expect(simulatedNativeVoice.startWithHypotheses).not.toHaveBeenCalled();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it.each(['segundo plano', 'perda de foco da tela', 'troca de conta'])('descarta resposta tardia após %s', async reason => {
    const { rerender } = await render(view());
    await startVoice();
    if (reason === 'segundo plano') await appState('change', 'background');
    else {
      if (reason === 'troca de conta') signInAs('bob-sintetico', 2);
      else mockIsFocused = false;
      await rerender(view());
    }
    await finishWith();
    if (reason === 'segundo plano') await appState('change');
    expect(simulatedNativeVoice.cancel).toHaveBeenCalledTimes(1);
    expect(simulatedNativeVoice.startWithHypotheses).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('bloqueia a confirmação antiga em novo login do mesmo UID', async () => {
    const { rerender } = await render(view());
    await startVoice();
    await finishWith();
    const confirm = await screen.findByRole('button', { name: CONFIRM });
    mockEpoch = { id: 2 };
    await fireEvent.press(confirm);
    signInAs('alice-sintetica', 2);
    await rerender(view());
    expect(screen.queryByLabelText('Sistólica')).toBeNull();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it.each(['segundo plano', 'barra de notificações'])('informa sincronização pendente após %s', async event => {
    let queue!: (write: ReadingWrite) => void;
    mockAdd.mockImplementationOnce(() => new Promise(resolve => { queue = resolve; }));
    await render(view());
    await startVoice();
    await finishWith();
    await press(CONFIRM);
    expect(mockAdd).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(PENDING)).toBeNull();
    if (event === 'segundo plano') {
      await appState('change', 'background');
      await appState('change', 'active');
    } else {
      await appState('blur');
      await appState('blur');
    }
    let acknowledge!: () => void;
    const sync = new Promise<void>(resolve => { acknowledge = resolve; });
    await act(() => queue({ readingId: 'leitura-sintetica', status: 'pending', sync }));
    expect(screen.getByText('Pendente de sincronização')).toBeOnTheScreen();
    expect(await screen.findByText(PENDING)).toBeOnTheScreen();
    expect(screen.queryByText(INTERRUPTED)).toBeNull();
    expect(mockAdd).toHaveBeenCalledTimes(1);
    await act(() => acknowledge());
    expect(screen.queryByText(PENDING)).toBeNull();
    expect(screen.queryByText(INTERRUPTED)).toBeNull();
    expect(mockAdd).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Sistólica')).toBeNull();
  });
});
