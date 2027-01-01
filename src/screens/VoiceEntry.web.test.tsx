import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ReadingSyncFeedback } from '@/components/bp/ReadingSyncFeedback';
import type { UseSessionResult } from '@/features/auth/useSession';
import { ConsentGateContext } from '@/features/privacy/useConsentGate';
import { useReadingSyncStatus } from '@/features/readings/reading-sync-status';
import { addReading, type ReadingWrite } from '@/features/readings/readings.repo';
import type { LocalWebSpeech } from '@/services/recognition/web-voice.web';

import { auditAccessibility } from '../../test-mocks/audit-accessibility';
import { VoiceEntry } from './VoiceEntry.web';

const mockExpoExtra: { webVoiceEnabled?: boolean } = {};
let mockSession: UseSessionResult;
let mockEpoch: UseSessionResult['sessionEpoch'];
let mockIsFocused: boolean;
const mockLoadRegistration = jest.fn();
jest.mock('expo-constants', () => ({ expoConfig: { get extra() { return mockExpoExtra; } } }));
jest.mock('expo-router', () => ({ useIsFocused: () => mockIsFocused }));
jest.mock('@/features/auth/useSession', () => ({ useSession: () => mockSession }));
jest.mock('@/features/auth/auth.repo', () => ({ subscribePrivacyConsent: jest.fn() }));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
jest.mock('@/features/readings/readings.repo', () => ({ addReading: jest.fn() }));
// Jest CommonJS não executa import() nativo. O módulo retornado é a tela real.
jest.mock('./loadVoiceRegistration.web', () => ({
  loadVoiceRegistration: async () => {
    await mockLoadRegistration();
    return jest.requireActual('./VoiceRegistration.web');
  },
}));

const instances: SimulatedSpeechRecognition[] = [];
class SimulatedSpeechRecognition implements LocalWebSpeech {
  static available = jest.fn<Promise<unknown>, [unknown]>();
  static install = jest.fn<Promise<boolean>, [unknown]>();
  static getUserMedia = jest.fn();
  static startImmediately = true;

  #local = false;
  get processLocally() { return this.#local; }
  set processLocally(value: boolean) { this.#local = value; }
  lang = '';
  continuous = true;
  interimResults = true;
  maxAlternatives = 4;
  onstart: LocalWebSpeech['onstart'] = null;
  onspeechend: LocalWebSpeech['onspeechend'] = null;
  onaudioend: LocalWebSpeech['onaudioend'] = null;
  onresult: LocalWebSpeech['onresult'] = null;
  onerror: LocalWebSpeech['onerror'] = null;
  onend: LocalWebSpeech['onend'] = null;
  start = jest.fn(() => {
    if (SimulatedSpeechRecognition.startImmediately) this.onstart?.();
  });
  stop = jest.fn();
  abort = jest.fn(() => this.onend?.());

  constructor() { instances.push(this); }
}

const ENTRY = 'Registrar por voz';
const INSTALL = 'Instalar pacote pt-BR local';
const CANCEL_INSTALL = 'Cancelar instalação';
const RECHECK = 'Verificar pacote novamente';
const MODEL_OPTIONS = { langs: ['pt-BR'], processLocally: true };
const PENDING = 'Pendente de sincronização';
const CONFIRM = 'Confirmar e salvar medição';
const mockAdd = jest.mocked(addReading);
const onSaved = jest.fn();
const globals = new Map<string, PropertyDescriptor | undefined>();

function replaceGlobal(name: string, value: unknown) {
  if (!globals.has(name)) globals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  Object.defineProperty(globalThis, name, { configurable: true, value });
}

function signInAs(uid: string, id: number) {
  mockEpoch = { id };
  mockSession = {
    user: { uid } as UseSessionResult['user'],
    sessionEpoch: mockEpoch,
    getSessionEpoch: () => mockEpoch,
    isLoading: false,
    signIn: jest.fn(),
    signOut: jest.fn(),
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

function simulatedResult(text: string | string[], isFinal = true) {
  const alternatives = typeof text === 'string' ? [text] : text;
  return { resultIndex: 0, results: [{
    isFinal, length: alternatives.length,
    ...Object.fromEntries(alternatives.map((transcript, index) => [index, { transcript, confidence: 0.99 - index / 10 }])),
  }] };
}

async function startVoice() {
  await fireEvent.press(await screen.findByRole('button', { name: ENTRY }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Começar a falar' }));
  await screen.findByText('Ouvindo. Diga uma única medição.');
  return instances.at(-1)!;
}

async function recognized(speech: SimulatedSpeechRecognition, hypotheses = ['doze por oito, pulso setenta e dois', '12 por 8, pulso 72']) {
  await act(() => {
    speech.onresult?.(simulatedResult(hypotheses));
    speech.onend?.();
  });
  return screen.findByRole('button', { name: CONFIRM });
}

beforeEach(() => {
  jest.clearAllMocks();
  instances.length = 0;
  delete mockExpoExtra.webVoiceEnabled;
  mockIsFocused = true;
  signInAs('alice-synthetic', 1);
  SimulatedSpeechRecognition.available.mockResolvedValue('available');
  SimulatedSpeechRecognition.install.mockReset().mockResolvedValue(true);
  SimulatedSpeechRecognition.startImmediately = true;
  mockAdd.mockResolvedValue({ readingId: 'reading-synthetic', status: 'synchronized' });
  replaceGlobal('isSecureContext', true);
  replaceGlobal('SpeechRecognition', SimulatedSpeechRecognition);
  replaceGlobal('navigator', { mediaDevices: { getUserMedia: SimulatedSpeechRecognition.getUserMedia } });
  replaceGlobal('document', new EventTarget());
  replaceGlobal('window', new EventTarget());
});

afterEach(() => {
  jest.useRealTimers();
  for (const [name, descriptor] of globals) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
  globals.clear();
});

describe('V2 Web · reconhecedor do navegador SIMULADO', () => {
  it('flag ausente ou consentimento ausente não consulta capacidade nem carrega a captura', async () => {
    const { rerender } = await render(view());
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();
    mockExpoExtra.webVoiceEnabled = true;
    await rerender(view(false));
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();
    expect(screen.queryByText('Voz (homologação)')).toBeNull();
    expect(SimulatedSpeechRecognition.available).not.toHaveBeenCalled();
    expect(SimulatedSpeechRecognition.getUserMedia).not.toHaveBeenCalled();
    expect(mockLoadRegistration).not.toHaveBeenCalled();
  });

  it.each([
    ['insecure-context', 'A voz local exige uma página segura (HTTPS ou localhost).'],
    ['api-unavailable', 'Este navegador não oferece a API de reconhecimento de voz local.'],
    ['process-locally-unavailable', 'A API deste navegador não oferece a opção processLocally para reconhecer voz no dispositivo.'],
    ['downloadable', 'O pacote pt-BR para voz local ainda não está instalado.'],
    ['downloading', 'O navegador está baixando o pacote pt-BR para voz local.'],
  ])('mostra diagnóstico fixo para %s', async (capability, message) => {
    mockExpoExtra.webVoiceEnabled = true;
    if (capability === 'insecure-context') replaceGlobal('isSecureContext', false);
    if (capability === 'api-unavailable') replaceGlobal('SpeechRecognition', undefined);
    if (capability === 'process-locally-unavailable') {
      class SimulatedSpeechWithoutLocalOption {}
      replaceGlobal('SpeechRecognition', SimulatedSpeechWithoutLocalOption);
    }
    SimulatedSpeechRecognition.available.mockResolvedValue(capability);
    await render(view());
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(screen.getByText('Voz (homologação)')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();
    expect(!!screen.queryByRole('button', { name: INSTALL })).toBe(capability === 'downloadable');
    // Sem ação possível neste navegador, aponta a saída; com pacote a baixar, explica o que acontece.
    const isBlocked = !['downloadable', 'downloading'].includes(capability);
    expect(!!screen.queryByText('O registro manual acima continua disponível.')).toBe(isBlocked);
    expect(!!screen.queryByText(`Código do diagnóstico: ${capability}`)).toBe(isBlocked);
    expect(!!screen.queryByText(/O navegador baixa o pacote uma vez/)).toBe(capability === 'downloadable');
    expect(instances).toHaveLength(0);
    expect(SimulatedSpeechRecognition.install).not.toHaveBeenCalled();
  });

  it.each([
    ['sem função available', undefined, 'available-missing',
      'A API de voz deste navegador não oferece a função para verificar o reconhecimento local em português (Brasil).'],
    ['com resposta unavailable', 'unavailable', 'unavailable',
      'O navegador informou que o reconhecimento local em português (Brasil) está indisponível.'],
    ['com rejeição da consulta', undefined, 'check-failed',
      'Ocorreu um erro ao verificar o reconhecimento local em português (Brasil) neste navegador.'],
    ['com resposta inesperada', 'SENTINELA DO NAVEGADOR', 'unexpected-value',
      'O navegador retornou uma resposta inesperada ao verificar a voz local em português (Brasil).'],
    ['com resposta undefined', undefined, 'unexpected-value',
      'O navegador retornou uma resposta inesperada ao verificar a voz local em português (Brasil).'],
  ])('mostra mensagem e código %s', async (_scenario, response, code, message) => {
    mockExpoExtra.webVoiceEnabled = true;
    SimulatedSpeechRecognition.available.mockResolvedValue(response);
    if (code === 'available-missing') {
      class SimulatedSpeechWithoutAvailable extends SimulatedSpeechRecognition {}
      Object.defineProperty(SimulatedSpeechWithoutAvailable, 'available', { value: undefined });
      replaceGlobal('SpeechRecognition', SimulatedSpeechWithoutAvailable);
    }
    if (code === 'check-failed') {
      SimulatedSpeechRecognition.available.mockRejectedValueOnce(new Error('SENTINELA DO NAVEGADOR'));
    }
    await render(view());
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(screen.getByText(`Código do diagnóstico: ${code}`)).toBeOnTheScreen();
    expect(screen.getByText('O registro manual acima continua disponível.')).toBeOnTheScreen();
    expect(screen.queryByText(/SENTINELA DO NAVEGADOR/)).toBeNull();
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();
    expect(screen.queryByRole('button', { name: INSTALL })).toBeNull();
    expect(instances).toHaveLength(0);
    expect(SimulatedSpeechRecognition.install).not.toHaveBeenCalled();
    expect(SimulatedSpeechRecognition.getUserMedia).not.toHaveBeenCalled();
    expect(mockLoadRegistration).not.toHaveBeenCalled();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('downloadable sem install mantém o motivo e não oferece o botão de instalação', async () => {
    mockExpoExtra.webVoiceEnabled = true;
    class SimulatedSpeechWithoutInstall extends SimulatedSpeechRecognition {}
    Object.defineProperty(SimulatedSpeechWithoutInstall, 'install', { value: undefined });
    replaceGlobal('SpeechRecognition', SimulatedSpeechWithoutInstall);
    SimulatedSpeechRecognition.available.mockResolvedValue('downloadable');
    await render(view());
    expect(await screen.findByText('O pacote pt-BR para voz local ainda não está instalado.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: INSTALL })).toBeNull();
  });

  it('instala por toque, ignora toque repetido e só libera a voz após available', async () => {
    mockExpoExtra.webVoiceEnabled = true;
    let finishInstall!: (value: boolean) => void;
    let finishProbe!: (value: string) => void;
    SimulatedSpeechRecognition.available.mockResolvedValueOnce('downloadable')
      .mockImplementationOnce(() => new Promise(resolve => { finishProbe = resolve; }));
    SimulatedSpeechRecognition.install.mockImplementationOnce(() => new Promise(resolve => { finishInstall = resolve; }));
    await render(view());
    await fireEvent.press(await screen.findByRole('button', { name: INSTALL }));
    expect(screen.getByText('Instalando o pacote local de português (Brasil)…')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();
    const pendingInstall = screen.getByRole('button', { name: INSTALL });
    expect(pendingInstall).toBeDisabled();
    await fireEvent.press(pendingInstall);
    expect(SimulatedSpeechRecognition.install.mock.calls).toEqual([[MODEL_OPTIONS]]);
    await act(() => finishInstall(true));
    expect(SimulatedSpeechRecognition.available.mock.calls).toEqual([[MODEL_OPTIONS], [MODEL_OPTIONS]]);
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();

    await act(() => finishProbe('available'));
    expect(screen.getByText('O pacote pt-BR para voz local está pronto.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: ENTRY })).toBeEnabled();
    expect(mockLoadRegistration).not.toHaveBeenCalled();
    expect(instances).toHaveLength(0);
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it.each(['retorna false', 'rejeita', 'não deixa o pacote pronto'])('mostra falha quando o navegador %s', async result => {
    mockExpoExtra.webVoiceEnabled = true;
    SimulatedSpeechRecognition.available.mockResolvedValue('downloadable');
    if (result === 'retorna false') SimulatedSpeechRecognition.install.mockResolvedValueOnce(false);
    if (result === 'rejeita') SimulatedSpeechRecognition.install.mockRejectedValueOnce(new Error('SENTINELA DO NAVEGADOR'));
    await render(view());
    await fireEvent.press(await screen.findByRole('button', { name: INSTALL }));
    expect(await screen.findByText('Não foi possível preparar o pacote pt-BR local. Verifique novamente ou use o registro manual.')).toBeOnTheScreen();
    expect(SimulatedSpeechRecognition.available.mock.calls).toEqual([[MODEL_OPTIONS], [MODEL_OPTIONS]]);
    expect(screen.queryByText(/SENTINELA DO NAVEGADOR/)).toBeNull();
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();
    expect(instances).toHaveLength(0);
  });

  it.each(['cancelamento', 'timeout'])('ignora o resultado após %s e permite reverificação explícita', async outcome => {
    jest.useFakeTimers();
    mockExpoExtra.webVoiceEnabled = true;
    let finishInstall!: (value: boolean) => void;
    SimulatedSpeechRecognition.available.mockResolvedValue('downloadable');
    SimulatedSpeechRecognition.install.mockImplementationOnce(() => new Promise(resolve => { finishInstall = resolve; }));
    await render(view());
    await fireEvent.press(await screen.findByRole('button', { name: INSTALL }));
    if (outcome === 'cancelamento') await fireEvent.press(screen.getByRole('button', { name: CANCEL_INSTALL }));
    else await act(() => jest.advanceTimersByTimeAsync(120_000));
    const message = outcome === 'cancelamento'
      ? 'Espera pela instalação cancelada. O navegador pode continuar baixando o pacote.'
      : 'O tempo de instalação do pacote pt-BR expirou. Verifique novamente ou use o registro manual.';
    expect(await screen.findByText(message)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: RECHECK }));
    expect(await screen.findByText('O navegador está baixando o pacote pt-BR para voz local.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: INSTALL })).toBeNull();
    await act(() => finishInstall(true));
    expect(SimulatedSpeechRecognition.available).toHaveBeenCalledTimes(2);
    expect(SimulatedSpeechRecognition.install).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();

    SimulatedSpeechRecognition.available.mockResolvedValue('available');
    await fireEvent.press(screen.getByRole('button', { name: RECHECK }));
    expect(await screen.findByRole('button', { name: ENTRY })).toBeEnabled();
    expect(instances).toHaveLength(0);
  });

  it.each(['bob-synthetic', 'alice-synthetic'])('troca de epoch para %s ignora a instalação anterior', async nextUid => {
    mockExpoExtra.webVoiceEnabled = true;
    let finishInstall!: (value: boolean) => void;
    SimulatedSpeechRecognition.available.mockResolvedValue('downloadable');
    SimulatedSpeechRecognition.install.mockImplementationOnce(() => new Promise(resolve => { finishInstall = resolve; }));
    const { rerender } = await render(view());
    const install = await screen.findByRole('button', { name: INSTALL });
    await fireEvent.press(install);

    // A sessão ao vivo já mudou, antes de React trocar a árvore de componentes.
    mockEpoch = { id: 2 };
    await act(() => finishInstall(true));
    expect(SimulatedSpeechRecognition.available).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();

    signInAs(nextUid, 2);
    await rerender(view());
    expect(await screen.findByRole('button', { name: INSTALL })).toBeEnabled();
    expect(screen.queryByText('O pacote pt-BR para voz local está pronto.')).toBeNull();
    expect(SimulatedSpeechRecognition.install).toHaveBeenCalledTimes(1);
    expect(instances).toHaveLength(0);
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('verifica a capacidade sem instanciar o motor e carrega a captura só após toque', async () => {
    mockExpoExtra.webVoiceEnabled = true;
    await render(view());
    const entry = await screen.findByRole('button', { name: ENTRY });
    expect(screen.getByText('Voz (homologação)')).toBeOnTheScreen();
    expect(instances).toHaveLength(0);
    expect(mockLoadRegistration).not.toHaveBeenCalled();

    await fireEvent.press(entry);
    expect(await screen.findByRole('button', { name: 'Começar a falar' })).toBeOnTheScreen();
    expect(mockLoadRegistration).toHaveBeenCalledTimes(1);
    expect(instances).toHaveLength(0);
    expect(SimulatedSpeechRecognition.getUserMedia).not.toHaveBeenCalled();
  });

  it('se a captura demora a ser baixada, avisa que o registro manual continua e abre quando ela chega', async () => {
    mockExpoExtra.webVoiceEnabled = true;
    let arrive = () => undefined as void;
    mockLoadRegistration.mockReturnValueOnce(new Promise<void>((resolve) => { arrive = resolve; }));
    await render(view());
    const entry = await screen.findByRole('button', { name: ENTRY });
    jest.useFakeTimers();
    try {
      await fireEvent.press(entry);
      await act(() => jest.advanceTimersByTimeAsync(9_000));
      expect(screen.queryByText(/ainda está carregando/)).toBeNull();
      await act(() => jest.advanceTimersByTimeAsync(1_000));
      expect(screen.getByText(/^O registro por voz ainda está carregando\..*registro manual/)).toBeOnTheScreen();
      await act(async () => { arrive(); });
    } finally {
      jest.useRealTimers();
    }
    expect(await screen.findByRole('button', { name: 'Começar a falar' })).toBeOnTheScreen();
    expect(screen.queryByText(/ainda está carregando/)).toBeNull();
  });

  it('preserva a revisão no blur, confirma uma vez e aguarda ACK para oferecer segunda medição', async () => {
    mockExpoExtra.webVoiceEnabled = true;
    let queue!: (write: ReadingWrite) => void;
    mockAdd.mockImplementationOnce(() => new Promise(resolve => { queue = resolve; }));
    await render(view());
    const speech = await startVoice();
    expect(speech).toMatchObject({ processLocally: true, lang: 'pt-BR', maxAlternatives: 5 });
    const finish = screen.getByRole('button', { name: 'Terminar fala' });
    await fireEvent.press(finish);
    await fireEvent.press(finish);
    expect(speech.start).toHaveBeenCalledTimes(1);
    expect(speech.stop).toHaveBeenCalledTimes(1);

    const confirm = await recognized(speech);
    expect(mockAdd).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Sistólica').props.value).toBe('120');
    expect(auditAccessibility(screen)).toEqual([]);
    await fireEvent.changeText(screen.getByLabelText('Sistólica'), '135');
    await act(() => window.dispatchEvent(new Event('blur')));
    expect(screen.getByLabelText('Sistólica').props.value).toBe('135');
    await fireEvent.press(confirm);
    await act(() => window.dispatchEvent(new Event('blur')));
    await fireEvent.press(confirm);
    expect(mockAdd).toHaveBeenCalledTimes(1);
    expect(mockAdd).toHaveBeenCalledWith('alice-synthetic', {
      systolic: 135, diastolic: 80, pulse: 72, note: null,
      measuredAt: expect.any(Date), source: 'voice', sessionReadings: null,
    });
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(onSaved).not.toHaveBeenCalled();
    let acknowledge!: () => void;
    const sync = new Promise<void>(resolve => { acknowledge = resolve; });
    await act(() => queue({ readingId: 'reading-synthetic', status: 'pending', sync }));
    expect(screen.getByText('Pendente de sincronização')).toBeOnTheScreen();
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 'reading-synthetic', systolic: 135 }));
    await act(() => acknowledge());
    expect(screen.queryByText('Pendente de sincronização')).toBeNull();
    expect(screen.getByText('Medição sincronizada')).toBeOnTheScreen();
  });

  it('toques repetidos durante a verificação do pacote iniciam uma única captura', async () => {
    mockExpoExtra.webVoiceEnabled = true;
    await render(view());
    await fireEvent.press(await screen.findByRole('button', { name: ENTRY }));
    let available!: (value: string) => void;
    SimulatedSpeechRecognition.available.mockImplementationOnce(() => new Promise(resolve => { available = resolve; }));
    const start = await screen.findByRole('button', { name: 'Começar a falar' });
    await fireEvent.press(start);
    await fireEvent.press(start);
    expect(instances).toHaveLength(1);

    await act(() => available('available'));
    await screen.findByText('Ouvindo. Diga uma única medição.');
    expect(instances[0].start).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
  });

  it('cancelar durante captura libera microfone e descarta retorno tardio', async () => {
    mockExpoExtra.webVoiceEnabled = true;
    await render(view());
    const speech = await startVoice();
    const late = speech.onresult;
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    await act(() => late?.(simulatedResult('doze por oito')));
    expect(speech.abort).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('cancelar revisão descarta valores e não escreve', async () => {
    mockExpoExtra.webVoiceEnabled = true;
    await render(view());
    await recognized(await startVoice());
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByLabelText('Sistólica')).toBeNull();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it.each([['oitenta por cento e vinte', '80/120'], ['oito por doze', '8 por 12']])(
    'F8: revisa hipóteses concordantes na ordem reconhecida e bloqueia a confirmação (%#)', async (...hypotheses) => {
      mockExpoExtra.webVoiceEnabled = true;
      await render(view());
      const confirm = await recognized(await startVoice(), hypotheses);

      expect(screen.getByLabelText('Sistólica')).toHaveDisplayValue('80');
      expect(screen.getByLabelText('Diastólica')).toHaveDisplayValue('120');
      expect(screen.getByText('A sistólica deve ser maior que a diastólica.')).toBeOnTheScreen();
      expect(confirm).toBeDisabled();
      await fireEvent.press(confirm);
      expect(mockAdd).not.toHaveBeenCalled();
    },
  );

  it.each(['silêncio', 'parcial', 'falha', 'comando de voz'])('ignora %s sem salvar ou liberar confirmação', async reason => {
    mockExpoExtra.webVoiceEnabled = true;
    await render(view());
    const speech = await startVoice();
    await act(() => {
      if (reason === 'parcial') speech.onresult?.(simulatedResult('doze por oito', false));
      if (reason === 'falha') speech.onerror?.({ error: 'not-allowed', message: 'dado sintético sensível' });
      if (reason === 'comando de voz') speech.onresult?.(simulatedResult('salvar'));
      speech.onend?.();
    });
    const alert = await screen.findByRole('alert');
    expect(alert).not.toHaveTextContent(/dado sintético sensível/);
    expect(screen.queryByText(/dado sintético sensível/)).toBeNull();
    expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('troca de conta aborta a captura e ignora o final da conta anterior', async () => {
    mockExpoExtra.webVoiceEnabled = true;
    const { rerender } = await render(view());
    const speech = await startVoice();
    const late = speech.onresult;
    signInAs('bob-synthetic', 2);
    await rerender(view());
    await act(() => late?.(simulatedResult('doze por oito')));
    expect(speech.abort).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('novo login com o mesmo UID descarta a revisão e uma ação de confirmação antiga', async () => {
    mockExpoExtra.webVoiceEnabled = true;
    const { rerender } = await render(view());
    const oldConfirm = await recognized(await startVoice());

    await act(async () => {
      // A identidade ao vivo já mudou, mesmo se o React ainda exibir o botão anterior.
      mockEpoch = { id: 2 };
      await fireEvent.press(oldConfirm);
    });
    signInAs('alice-synthetic', 2);
    await rerender(view());
    expect(screen.queryByLabelText('Sistólica')).toBeNull();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it.each([['', 'doze por oito'], ['doze por oito', 'treze por nove']])(
    'recusa hipóteses divergentes no produto (%#)', async (...hypotheses) => {
      mockExpoExtra.webVoiceEnabled = true;
      await render(view());
      const speech = await startVoice();
      await act(() => {
        speech.onresult?.(simulatedResult(hypotheses));
        speech.onend?.();
      });
      expect(await screen.findByRole('alert')).toHaveTextContent(/hipóteses diferentes/);
      expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull();
      expect(mockAdd).not.toHaveBeenCalled();
    },
  );

  it('ignora o blur enquanto o navegador aguarda a permissão do microfone', async () => {
    mockExpoExtra.webVoiceEnabled = true;
    SimulatedSpeechRecognition.startImmediately = false;
    await render(view());
    await fireEvent.press(await screen.findByRole('button', { name: ENTRY }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Começar a falar' }));
    expect(await screen.findByText('Abrindo o microfone…')).toBeOnTheScreen();
    const speech = instances.at(-1)!;
    expect(speech.start).toHaveBeenCalledTimes(1);

    await act(() => window.dispatchEvent(new Event('blur')));
    expect(speech.abort).not.toHaveBeenCalled();
    expect(screen.getByText('Abrindo o microfone…')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();

    await act(() => speech.onstart?.());
    expect(screen.getByText('Ouvindo. Diga uma única medição.')).toBeOnTheScreen();
    expect(await recognized(speech)).toBeOnTheScreen();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it.each(['visibilitychange', 'pagehide', 'blur'])('aborta durante a escuta e descarta final tardio no evento Web %s', async event => {
    mockExpoExtra.webVoiceEnabled = true;
    await render(view());
    const speech = await startVoice();
    const lateResult = speech.onresult;
    const lateEnd = speech.onend;
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    await act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(speech.abort).not.toHaveBeenCalled();

    await act(() => {
      if (event === 'visibilitychange') {
        Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
        document.dispatchEvent(new Event(event));
      } else {
        window.dispatchEvent(new Event(event));
      }
    });
    await act(() => {
      lateResult?.(simulatedResult('doze por oito'));
      lateEnd?.();
    });
    expect(speech.abort).toHaveBeenCalledTimes(1);
    expect(speech.start).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toHaveTextContent('Tentativa cancelada. Nenhuma medição foi salva.');
    expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('mantém a confirmação no epoch original se a revisão fecha durante a escrita local', async () => {
    mockExpoExtra.webVoiceEnabled = true;
    let queue!: (write: ReadingWrite) => void;
    mockAdd.mockImplementationOnce(() => new Promise(resolve => { queue = resolve; }));
    const { rerender } = await render(view());
    await fireEvent.press(await recognized(await startVoice()));
    expect(mockAdd).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(PENDING)).toBeNull();
    mockIsFocused = false;
    await rerender(view());
    await act(() => queue({ readingId: 'late', status: 'pending', sync: new Promise<void>(() => {}) }));
    mockIsFocused = true;
    await rerender(view());
    expect(screen.getByText(PENDING)).toBeOnTheScreen();
    expect(mockAdd).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();

    signInAs('alice-synthetic', 2);
    await rerender(view());
    expect(screen.queryByText(PENDING)).toBeNull();
    expect(screen.queryByLabelText('Sistólica')).toBeNull();
  });
});
