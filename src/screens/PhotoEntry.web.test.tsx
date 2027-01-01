// Fotografia Web EXPERIMENTAL · câmera, vídeo e canvas SIMULADOS (rotulados). O que é real: entrada,
// carga sob demanda, tela, hook, sessão, recorte pela guia, revisão e porta de confirmação da V2. O
// repositório é simulado. O visor é SINTÉTICO, com valores inventados e pintado direto no
// getImageData simulado. Não há foto real.
//
// Decodificador: nos testes de FLUXO ele é SIMULADO e devolve o que foi pintado. Cada leitura real
// custa cerca de 0,6 s de CPU síncrona, e no CI isso estourava o tempo. O decodificador simulado
// ainda recebe a imagem recortada e confere seu tamanho. Os casos rotulados "DECODIFICAÇÃO REAL"
// usam o H-seg congelado de verdade, do visor pintado até a escrita. A cobertura do algoritmo fica
// no teste do próprio decodificador, no diretório do leitor.
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ReadingSyncFeedback } from '@/components/bp/ReadingSyncFeedback';
import type { UseSessionResult } from '@/features/auth/useSession';
import { ConsentGateContext } from '@/features/privacy/useConsentGate';
import { useReadingSyncStatus } from '@/features/readings/reading-sync-status';
import { addReading, type ReadingWrite } from '@/features/readings/readings.repo';
import { logError } from '@/lib/logger';

import { auditAccessibility } from '../../test-mocks/audit-accessibility';
import { PhotoEntry } from './PhotoEntry.web';

type Device = 'gtech' | 'generic';
const mockExpoExtra: { webPhotoEnabled?: boolean } = {};
let mockSession: UseSessionResult;
let mockEpoch: UseSessionResult['sessionEpoch'];
let mockIsFocused: boolean;
const mockLoadRegistration = jest.fn();
const mockNetwork = { onLine: true };
jest.mock('expo-constants', () => ({ expoConfig: { get extra() { return mockExpoExtra; } } }));
jest.mock('expo-router', () => ({ useIsFocused: () => mockIsFocused }));
jest.mock('@/features/auth/useSession', () => ({ useSession: () => mockSession }));
jest.mock('@/features/auth/auth.repo', () => ({ subscribePrivacyConsent: jest.fn() }));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
jest.mock('@/features/readings/readings.repo', () => ({ addReading: jest.fn() }));
// Jest CommonJS não executa import() nativo. O módulo retornado é a tela real.
jest.mock('./loadPhotoRegistration.web', () => ({
  loadPhotoRegistration: async () => {
    await mockLoadRegistration();
    return jest.requireActual('./PhotoRegistration.web');
  },
}));
// Só as primitivas do navegador são trocadas: a sessão real recebe vídeo, stream e canvas SIMULADOS.
jest.mock('@/services/recognition/web-photo-hseg.web', () => {
  const actual = jest.requireActual('@/services/recognition/web-photo-hseg.web');
  return {
    ...actual,
    createPhotoHsegSession: (_video: unknown, onState: unknown, onCandidates: unknown) =>
      actual.createPhotoHsegSession(() => mockCamera.video, onState, onCandidates, mockCamera.environment),
  };
});

// Decodificador SIMULADO por padrão; `mockDecoder.real = true` usa o H-seg congelado. Única referência
// deste teste ao diretório do leitor (lista explícita de testes em not-enabled.test.ts).
const mockDecoder = { real: false, calls: [] as { width: number; height: number; device: string }[] };
jest.mock('@/domain/seven-segment/decode-seven-segment', () => {
  const actual = jest.requireActual('@/domain/seven-segment/decode-seven-segment');
  return {
    ...actual,
    decodeSevenSegment: (image: { width: number; height: number }, device: Device) => {
      mockDecoder.calls.push({ width: image.width, height: image.height, device });
      if (mockDecoder.real) return actual.decodeSevenSegment(image, device);
      const [systolic, diastolic, pulse] = mockCamera.scene.values.map(value => value === ''
        ? { status: 'uncertain', reason: 'simulado' } : { status: 'candidate', value: Number(value) });
      return { systolic, diastolic, pulse };
    },
  };
});

// ---- Visor SINTÉTICO (mesma geometria da demo; valores inventados) ----
const ROWS: Record<Device, [number, number][]> = {
  gtech: [[0.05, 0.3], [0.44, 0.3], [0.78, 0.19]],
  generic: [[0.14, 0.26], [0.47, 0.25], [0.79, 0.18]],
};
const SEGMENTS: Record<string, string> = {
  0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg',
};
// Fixtures reaproveitadas: o mesmo visor (modelo, valores e tamanho) é pintado uma única vez.
const PAINTED = new Map<string, Uint8ClampedArray>();
function syntheticLcdRgba(width: number, height: number, device: Device, values: [string, string, string]) {
  const key = `${device}:${values.join('/')}:${width}x${height}`;
  const cached = PAINTED.get(key);
  // Cópia: o adaptador zera o RGBA depois de converter para cinza.
  if (cached) return Uint8ClampedArray.from(cached);
  const gray = new Uint8Array(width * height).fill(190);
  const fill = (x0: number, y0: number, w: number, h: number) => {
    for (let y = Math.max(0, Math.round(y0)); y < Math.min(height, Math.round(y0 + h)); y++) {
      for (let x = Math.max(0, Math.round(x0)); x < Math.min(width, Math.round(x0 + w)); x++) gray[y * width + x] = 48;
    }
  };
  values.forEach((value, row) => {
    const [top, size] = ROWS[device][row];
    const h = size * height, w = 0.5 * h, t = 0.09 * h, gap = 2, half = h / 2, length = half - t / 2 - 2 * gap;
    [...value].reverse().forEach((ch, k) => {
      const x = 0.95 * width - (k + 1) * 0.62 * h;
      const y = top * height;
      const boxes: Record<string, [number, number, number, number]> = {
        a: [x + t / 2, y, w - t, t], g: [x + t / 2, y + half - t / 2, w - t, t], d: [x + t / 2, y + h - t, w - t, t],
        f: [x, y + t / 2 + gap, t, length], b: [x + w - t, y + t / 2 + gap, t, length],
        e: [x, y + half + gap, t, length], c: [x + w - t, y + half + gap, t, length],
      };
      for (const segment of SEGMENTS[ch]) fill(...boxes[segment]);
    });
  });
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < gray.length; i++) { rgba[4 * i] = rgba[4 * i + 1] = rgba[4 * i + 2] = gray[i]; rgba[4 * i + 3] = 255; }
  PAINTED.set(key, rgba);
  return Uint8ClampedArray.from(rgba);
}

// ---- Câmera SIMULADA ----
const CAPTURE_INSTANT = new Date('2026-01-15T10:00:00Z').getTime();
type TorchConstraints = { advanced: [{ torch: boolean }] };
interface SimulatedTrack {
  stop: jest.Mock;
  readyState: 'live' | 'ended';
  isTorchOn: boolean;
  getCapabilities?: () => { torch?: boolean };
  applyConstraints: jest.Mock<Promise<void>, [TorchConstraints]>;
}
interface SimulatedCanvas { width: number; height: number; getContext: () => unknown }
const mockCamera = {
  scene: { device: 'gtech' as Device, values: ['120', '80', '72'] as [string, string, string] },
  frameError: null as Error | null,
  readCapabilities: undefined as SimulatedTrack['getCapabilities'],
  applyTorch: jest.fn<Promise<void>, [boolean]>(),
  lightsAtCapture: [] as boolean[],
  tracks: [] as SimulatedTrack[],
  canvases: [] as SimulatedCanvas[],
  video: null as unknown as HTMLVideoElement,
  environment: {
    getUserMedia: jest.fn(async () => {
      const track: SimulatedTrack = {
        readyState: 'live',
        isTorchOn: false,
        getCapabilities: mockCamera.readCapabilities,
        applyConstraints: jest.fn(async ({ advanced: [{ torch }] }: TorchConstraints) => {
          await mockCamera.applyTorch(torch);
          if (track.readyState === 'live') track.isTorchOn = torch;
        }),
        stop: jest.fn(() => {
          track.readyState = 'ended';
          track.isTorchOn = false;
        }),
      };
      mockCamera.tracks.push(track);
      return { getTracks: () => [track], getVideoTracks: () => [track] } as unknown as MediaStream;
    }),
    makeCanvas: () => {
      const canvas: SimulatedCanvas = {
        width: 0, height: 0,
        getContext: () => ({
          drawImage: jest.fn(() => { mockCamera.lightsAtCapture.push(mockCamera.tracks.at(-1)?.isTorchOn ?? false); }),
          getImageData: (_x: number, _y: number, w: number, h: number) => {
            if (mockCamera.frameError) throw mockCamera.frameError;
            return { data: syntheticLcdRgba(w, h, mockCamera.scene.device, mockCamera.scene.values) };
          },
        }),
      };
      mockCamera.canvases.push(canvas);
      return canvas as unknown as HTMLCanvasElement;
    },
    cameraAvailable: jest.fn(() => true),
    now: () => CAPTURE_INSTANT,
  },
};
function simulatedVideo() {
  return { srcObject: null as unknown, videoWidth: 1280, videoHeight: 720, play: jest.fn(async () => undefined), pause: jest.fn() };
}

const ENTRY = 'Registrar por fotografia';
const LABEL = 'Fotografia (homologação, experimental)';
const CONFIRM = 'Confirmar e salvar medição';
const TORCH_ON = 'Ligar luz de apoio';
const TORCH_OFF = 'Desligar luz de apoio';
const SLOW = { timeout: 15000 };
const mockAdd = jest.mocked(addReading);
const onSaved = jest.fn();
const globals = new Map<string, PropertyDescriptor | undefined>();

function replaceGlobal(name: string, value: unknown) {
  globals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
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
    <PhotoEntry onSaved={onSaved} />
  </ConsentGateContext.Provider>;
}
async function openCamera() {
  await fireEvent.press(await screen.findByRole('button', { name: ENTRY }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Abrir câmera' }));
  return screen.findByRole('button', { name: 'Capturar' });
}
async function captured() {
  await fireEvent.press(await openCamera());
  return screen.findByRole('button', { name: CONFIRM }, SLOW);
}
const value = (label: string) => screen.getByLabelText(label).props.value;
const released = () => mockCamera.tracks.every(track => track.readyState === 'ended')
  && (mockCamera.video as unknown as { srcObject: unknown }).srcObject === null
  && mockCamera.canvases.every(canvas => canvas.width === 0 && canvas.height === 0);

async function turnOnTorch() {
  await fireEvent.press(screen.getByRole('button', { name: TORCH_ON }));
  await screen.findByRole('button', { name: TORCH_OFF });
}

function expectTorchReleased(track: SimulatedTrack) {
  expect(track.applyConstraints).toHaveBeenLastCalledWith({ advanced: [{ torch: false }] });
  const calls = track.applyConstraints.mock.invocationCallOrder;
  expect(calls[calls.length - 1]).toBeLessThan(track.stop.mock.invocationCallOrder[0]);
  expect(track.readyState).toBe('ended');
  expect(track.isTorchOn).toBe(false);
}

beforeEach(() => {
  jest.clearAllMocks();
  delete mockExpoExtra.webPhotoEnabled;
  mockIsFocused = true;
  signInAs('alice-synthetic', 1);
  mockAdd.mockResolvedValue({ readingId: 'reading-synthetic', status: 'synchronized' });
  mockCamera.scene = { device: 'gtech', values: ['120', '80', '72'] };
  mockCamera.frameError = null;
  mockCamera.readCapabilities = () => ({ torch: true });
  mockCamera.applyTorch.mockReset().mockResolvedValue(undefined);
  mockCamera.lightsAtCapture = [];
  mockDecoder.real = false;
  mockDecoder.calls = [];
  mockCamera.tracks = [];
  mockCamera.canvases = [];
  mockCamera.video = simulatedVideo() as unknown as HTMLVideoElement;
  mockCamera.environment.cameraAvailable.mockReturnValue(true);
  mockNetwork.onLine = true;
  replaceGlobal('navigator', mockNetwork);
  replaceGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }));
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

describe('Fotografia Web EXPERIMENTAL · câmera e canvas SIMULADOS, visor SINTÉTICO', () => {
  it('flag ausente, flag diferente de true ou aceite ausente não exibem a entrada nem carregam a captura', async () => {
    const { rerender } = await render(view());
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();
    (mockExpoExtra as Record<string, unknown>).webPhotoEnabled = 'true';
    await rerender(view());
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();
    mockExpoExtra.webPhotoEnabled = true;
    await rerender(view(false));
    expect(screen.queryByRole('button', { name: ENTRY })).toBeNull();
    expect(mockLoadRegistration).not.toHaveBeenCalled();
    expect(mockCamera.environment.getUserMedia).not.toHaveBeenCalled();
  });

  it('exibe o texto experimental fixo e só carrega a tela ao tocar; a câmera só abre por ação explícita', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    await render(view());
    expect(await screen.findByText(LABEL)).toBeOnTheScreen();
    expect(mockLoadRegistration).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: ENTRY }));
    expect(await screen.findByRole('button', { name: 'Abrir câmera' })).toBeOnTheScreen();
    expect(screen.getByText(LABEL)).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'G-Tech BSPII' })).toBeOnTheScreen();
    expect(mockLoadRegistration).toHaveBeenCalledTimes(1);
    expect(mockCamera.environment.getUserMedia).not.toHaveBeenCalled();
  });

  it('se a tela demora a ser baixada, avisa que o registro manual continua e abre quando ela chega', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    let arrive = () => undefined as void;
    mockLoadRegistration.mockReturnValueOnce(new Promise<void>((resolve) => { arrive = resolve; }));
    await render(view());
    jest.useFakeTimers();
    try {
      await fireEvent.press(screen.getByRole('button', { name: ENTRY }));
      await act(() => jest.advanceTimersByTimeAsync(9_000));
      expect(screen.queryByText(/ainda está carregando/)).toBeNull();
      await act(() => jest.advanceTimersByTimeAsync(1_000));
      expect(screen.getByText(/^O registro por fotografia ainda está carregando\..*registro manual/)).toBeOnTheScreen();
      await act(async () => { arrive(); });
    } finally {
      jest.useRealTimers();
    }
    expect(await screen.findByRole('button', { name: 'Abrir câmera' })).toBeOnTheScreen();
    expect(screen.queryByText(/ainda está carregando/)).toBeNull();
  });

  it('na primeira abertura offline, permite tentar de novo pelo mesmo botão ao voltar a rede', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    mockNetwork.onLine = false;
    mockLoadRegistration.mockRejectedValueOnce(new Error('SENTINELA: falha ao carregar o chunk de fotografia'));
    await render(view());
    expect(mockLoadRegistration).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: ENTRY }));
    const offlineMessage = 'Sem conexão para carregar o registro por fotografia. Use o registro manual.';
    expect(await screen.findByText(offlineMessage)).toBeOnTheScreen();
    expect(screen.queryByText(/SENTINELA/)).toBeNull();
    expect(mockCamera.environment.getUserMedia).not.toHaveBeenCalled();
    expect(mockAdd).not.toHaveBeenCalled();

    mockNetwork.onLine = true;
    await act(() => window.dispatchEvent(new Event('online')));
    expect(mockLoadRegistration).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: ENTRY }));
    expect(await screen.findByRole('button', { name: 'Abrir câmera' })).toBeOnTheScreen();
    expect(screen.queryByText(offlineMessage)).toBeNull();
    expect(mockLoadRegistration).toHaveBeenCalledTimes(2);
    expect(mockCamera.environment.getUserMedia).not.toHaveBeenCalled();
  });

  it('UX · modelo escolhido antes da câmera; visor com sair, modelo, estado, luz e obturador', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    await render(view());
    await fireEvent.press(await screen.findByRole('button', { name: ENTRY }));
    await fireEvent.press(await screen.findByRole('radio', { name: /genérico/ }));
    // Privacidade em uma linha, detalhe recolhível; o aviso experimental segue visível.
    expect(screen.getByText(LABEL)).toBeOnTheScreen();
    expect(screen.queryByText(/não é o leitor definitivo/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /nada é enviado.*Saiba mais/ }));
    expect(screen.getByText(/não é o leitor definitivo/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir câmera' }));
    expect(await screen.findByRole('button', { name: 'Capturar' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: TORCH_ON })).toBeOnTheScreen();
    expect(screen.queryByRole('radio', { name: 'G-Tech BSPII' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Abrir câmera' })).toBeNull();
    expect(screen.getByText(/Modelo: Aparelho de braço genérico/)).toBeOnTheScreen();
    expect(screen.getByText(LABEL)).toBeOnTheScreen();
    expect(screen.getByText('Encaixe as bordas do visor na guia e toque em Capturar.').props.accessibilityLiveRegion).toBe('polite');
    expect(screen.getAllByRole('button', { name: 'Cancelar' })).toHaveLength(1);
    expect(auditAccessibility(screen)).toEqual([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(released()).toBe(true);
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('DECODIFICAÇÃO REAL · lê, revisa, confirma uma única vez com origem photo e a data da captura, e libera a câmera', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    mockDecoder.real = true;
    let queue!: (write: ReadingWrite) => void;
    mockAdd.mockImplementationOnce(() => new Promise(resolve => { queue = resolve; }));
    await render(view());
    const capture = await openCamera();
    await fireEvent.press(capture);
    await fireEvent.press(capture);
    const confirm = await screen.findByRole('button', { name: CONFIRM }, SLOW);
    expect(mockCamera.environment.getUserMedia).toHaveBeenCalledTimes(1);
    expect(mockDecoder.calls).toEqual([{ width: 400, height: 540, device: 'gtech' }]);
    expect(released()).toBe(true);
    expect(mockAdd).not.toHaveBeenCalled();
    expect([value('Sistólica'), value('Diastólica'), value('Pulso')]).toEqual(['120', '80', '72']);
    expect(screen.getByText(LABEL)).toBeOnTheScreen();
    expect(auditAccessibility(screen)).toEqual([]);

    await fireEvent.changeText(screen.getByLabelText('Sistólica'), '135');
    await fireEvent.press(confirm);
    await fireEvent.press(confirm);
    expect(mockAdd).toHaveBeenCalledTimes(1);
    expect(mockAdd).toHaveBeenCalledWith('alice-synthetic', {
      systolic: 135, diastolic: 80, pulse: 72, note: null,
      measuredAt: new Date(CAPTURE_INSTANT), source: 'photo', sessionReadings: null,
    });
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
    expect(logError).not.toHaveBeenCalled();
  });

  it('DECODIFICAÇÃO REAL · lê o outro modelo com gabarito quando escolhido', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    mockDecoder.real = true;
    mockCamera.scene = { device: 'generic', values: ['142', '91', '77'] };
    await render(view());
    await fireEvent.press(await screen.findByRole('button', { name: ENTRY }));
    await fireEvent.press(await screen.findByRole('radio', { name: /genérico/ }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Abrir câmera' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Capturar' }));
    await screen.findByRole('button', { name: CONFIRM }, SLOW);
    expect([value('Sistólica'), value('Diastólica'), value('Pulso')]).toEqual(['142', '91', '77']);
    expect(mockDecoder.calls).toEqual([{ width: 400, height: 520, device: 'generic' }]);
  });

  it('DECODIFICAÇÃO REAL · campo incerto chega vazio e pulso ausente não bloqueia a confirmação', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    mockDecoder.real = true;
    mockCamera.scene = { device: 'gtech', values: ['120', '80', ''] };
    await render(view());
    await captured();
    expect([value('Sistólica'), value('Diastólica'), value('Pulso')]).toEqual(['120', '80', '']);
    expect(screen.getByText(/Pulso: Incerto/)).toBeOnTheScreen();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('visor sem nenhum valor lido mostra mensagem fixa, sem revisão nem escrita', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    mockCamera.scene = { device: 'gtech', values: ['', '', ''] };
    await render(view());
    await fireEvent.press(await openCamera());
    expect(await screen.findByRole('alert', {}, SLOW)).toHaveTextContent(
      'Nenhum valor foi lido com segurança. Tire outra fotografia ou use o registro manual.',
    );
    expect(screen.queryByText('Confira os valores abaixo.')).toBeNull();
    expect(screen.queryByRole('header', { name: 'Revisar fotografia' })).toBeNull();
    expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull();
    expect(released()).toBe(true);
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('falha na leitura mostra mensagem fixa e nunca o texto da exceção', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    mockCamera.frameError = new Error('dado sintético sensível 120/80');
    await render(view());
    await fireEvent.press(await openCamera());
    expect(await screen.findByText(/Não foi possível preparar o quadro|Não foi possível ler esta fotografia/, {}, SLOW)).toBeOnTheScreen();
    expect(screen.queryByText(/sensível|120/)).toBeNull();
    expect(released()).toBe(true);
    expect(mockAdd).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it('permissão negada mostra mensagem fixa e cancelar volta ao manual', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    mockCamera.environment.getUserMedia.mockImplementationOnce(() => Promise.reject(Object.assign(new Error('x'), { name: 'NotAllowedError' })));
    await render(view());
    await fireEvent.press(await screen.findByRole('button', { name: ENTRY }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Abrir câmera' }));
    expect(await screen.findByText(/Permissão de câmera negada/)).toBeOnTheScreen();
    expect(mockCamera.environment.getUserMedia).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(await screen.findByRole('button', { name: ENTRY })).toBeOnTheScreen();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('navegador sem câmera segura informa e não chama getUserMedia', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    mockCamera.environment.cameraAvailable.mockReturnValue(false);
    await render(view());
    await fireEvent.press(await screen.findByRole('button', { name: ENTRY }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Abrir câmera' }));
    expect(await screen.findByText(/Câmera indisponível neste navegador/)).toBeOnTheScreen();
    expect(mockCamera.environment.getUserMedia).not.toHaveBeenCalled();
  });

  it('cancelar com a câmera aberta libera tudo e não devolve revisão', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    await render(view());
    await openCamera();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(await screen.findByRole('button', { name: ENTRY })).toBeOnTheScreen();
    await act(() => new Promise(resolve => setTimeout(resolve, 50)));
    expect(released()).toBe(true);
    expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('cancelar a revisão descarta os valores e não escreve', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    await render(view());
    await captured();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByLabelText('Sistólica')).toBeNull();
    expect(await screen.findByRole('button', { name: ENTRY })).toBeOnTheScreen();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('tirar outra fotografia descarta os candidatos, reabre a câmera e não escreve', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    await render(view());
    const oldConfirm = await captured();
    await fireEvent.press(screen.getByRole('button', { name: 'Tirar outra fotografia' }));
    expect(screen.queryByLabelText('Sistólica')).toBeNull();
    await fireEvent.press(oldConfirm);
    expect(await screen.findByRole('button', { name: 'Capturar' })).toBeOnTheScreen();
    expect(mockCamera.environment.getUserMedia).toHaveBeenCalledTimes(2);
    mockCamera.scene = { device: 'gtech', values: ['118', '76', '64'] };
    await fireEvent.press(screen.getByRole('button', { name: 'Capturar' }));
    await screen.findByRole('button', { name: CONFIRM }, SLOW);
    expect([value('Sistólica'), value('Diastólica'), value('Pulso')]).toEqual(['118', '76', '64']);
    expect(mockDecoder.calls).toHaveLength(2);
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('ocultar a página durante a revisão descarta o rascunho e não escreve', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    await render(view());
    const confirm = await captured();
    await act(() => {
      (document as unknown as { visibilityState: string }).visibilityState = 'hidden';
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(screen.queryByLabelText('Sistólica')).toBeNull();
    await fireEvent.press(confirm);
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('ocultar a página com a câmera aberta libera a câmera', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    await render(view());
    await openCamera();
    await act(async () => {
      (document as unknown as { visibilityState: string }).visibilityState = 'hidden';
      document.dispatchEvent(new Event('visibilitychange'));
      await new Promise(resolve => setTimeout(resolve, 50));
    });
    expect(released()).toBe(true);
    expect(screen.queryByRole('button', { name: 'Capturar' })).toBeNull();
  });

  it.each([['outra conta', 'bob-synthetic'], ['novo login do mesmo UID', 'alice-synthetic']])(
    'troca de identidade (%s) descarta a revisão e uma confirmação antiga', async (_case, uid) => {
      mockExpoExtra.webPhotoEnabled = true;
      const { rerender } = await render(view());
      const oldConfirm = await captured();
      await act(async () => {
        mockEpoch = null; // a identidade ao vivo já mudou, mesmo com o botão antigo na tela
        await fireEvent.press(oldConfirm);
      });
      signInAs(uid, 2);
      await rerender(view());
      expect(screen.queryByLabelText('Sistólica')).toBeNull();
      expect(mockAdd).not.toHaveBeenCalled();
      expect(released()).toBe(true);
    });

  it('sair da tela durante o ACK descarta o retorno tardio', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    let queue!: (write: ReadingWrite) => void;
    mockAdd.mockImplementationOnce(() => new Promise(resolve => { queue = resolve; }));
    const { rerender } = await render(view());
    await fireEvent.press(await captured());
    expect(mockAdd).toHaveBeenCalledTimes(1);
    mockIsFocused = false;
    await rerender(view());
    await act(() => queue({ readingId: 'late', status: 'pending', sync: new Promise<void>(() => {}) }));
    expect(screen.queryByLabelText('Sistólica')).toBeNull();
    expect(onSaved).not.toHaveBeenCalled();
  });
});

describe('Luz de apoio Web · track e lanterna SIMULADOS', () => {
  beforeEach(() => { mockExpoExtra.webPhotoEnabled = true; });

  it.each([
    ['método ausente', undefined],
    ['capacidade ausente', () => ({})],
    ['capacidade falsa', () => ({ torch: false })],
    ['consulta rejeitada', () => { throw new Error('erro bruto do navegador'); }],
  ] as const)('informa torch-missing (%s) e ainda permite capturar', async (_reason, capabilities) => {
    mockCamera.readCapabilities = capabilities;
    await render(view());
    const capture = await openCamera();
    expect(screen.getByText('Luz de apoio indisponível neste navegador.')).toBeOnTheScreen();
    expect(screen.getByText('Código: torch-missing')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Luz de apoio indisponível' })).toBeDisabled();
    expect(screen.queryByText(/erro bruto/)).toBeNull();
    await fireEvent.press(capture);
    expect(await screen.findByRole('button', { name: CONFIRM })).toBeOnTheScreen();
    expect(mockCamera.applyTorch).not.toHaveBeenCalled();
  });

  it('começa apagada, liga e desliga com ícone e texto, sem persistência ou logger', async () => {
    const storage = { setItem: jest.fn() };
    replaceGlobal('localStorage', storage);
    replaceGlobal('sessionStorage', storage);
    await render(view());
    await openCamera();
    const [track] = mockCamera.tracks;
    expect(track.applyConstraints).not.toHaveBeenCalled();
    expect(screen.getByText('Apagada')).toBeOnTheScreen();
    await turnOnTorch();
    expect(track.applyConstraints).toHaveBeenNthCalledWith(1, { advanced: [{ torch: true }] });
    expect(track.isTorchOn).toBe(true);
    expect(screen.getByText('Ligada')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: TORCH_OFF }));
    expect(track.applyConstraints).toHaveBeenNthCalledWith(2, { advanced: [{ torch: false }] });
    expect(screen.getByRole('button', { name: TORCH_ON })).toBeOnTheScreen();
    expect(track.isTorchOn).toBe(false);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(mockAdd).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it('ignora toques repetidos enquanto o comando está pendente', async () => {
    let resolve!: () => void;
    mockCamera.applyTorch.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
    await render(view());
    await openCamera();
    await fireEvent.press(screen.getByRole('button', { name: TORCH_ON }));
    const pending = screen.getByRole('button', { name: TORCH_ON, busy: true });
    await fireEvent.press(pending);
    await fireEvent.press(pending);
    expect(mockCamera.applyTorch).toHaveBeenCalledTimes(1);
    await act(() => resolve());
    expect(screen.getByRole('button', { name: TORCH_OFF, busy: false })).toBeOnTheScreen();
  });

  it('rejeição ao ligar mostra torch-apply-failed sem erro bruto e mantém a captura', async () => {
    mockCamera.applyTorch.mockRejectedValueOnce(new Error('erro bruto do navegador'));
    await render(view());
    const capture = await openCamera();
    await fireEvent.press(screen.getByRole('button', { name: TORCH_ON }));
    expect(screen.getByText('Não foi possível ajustar a luz de apoio.')).toBeOnTheScreen();
    expect(screen.getByText('Código: torch-apply-failed')).toBeOnTheScreen();
    expect(screen.queryByText(/erro bruto/)).toBeNull();
    expect(mockCamera.tracks[0].readyState).toBe('live');
    await fireEvent.press(capture);
    expect(await screen.findByRole('button', { name: CONFIRM })).toBeOnTheScreen();
    expect(logError).not.toHaveBeenCalled();
  });

  it('rejeição ao apagar encerra o track e mostra torch-apply-failed no cartão', async () => {
    await render(view());
    await openCamera();
    await turnOnTorch();
    mockCamera.applyTorch.mockRejectedValue(new Error('erro bruto do navegador'));
    await fireEvent.press(screen.getByRole('button', { name: TORCH_OFF }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível ajustar a luz de apoio. Código: torch-apply-failed');
    expectTorchReleased(mockCamera.tracks[0]);
    expect(released()).toBe(true);
    expect(logError).not.toHaveBeenCalled();
  });

  it('captura com a luz acesa, libera antes da revisão e abre a próxima foto apagada', async () => {
    const capture = await openCameraAfterRender();
    await turnOnTorch();
    await fireEvent.press(capture);
    await screen.findByRole('button', { name: CONFIRM });
    expect(mockCamera.lightsAtCapture).toEqual([true]);
    expectTorchReleased(mockCamera.tracks[0]);
    expect(released()).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Tirar outra fotografia' }));
    expect(await screen.findByRole('button', { name: TORCH_ON })).toBeOnTheScreen();
    expect(mockCamera.tracks[1].applyConstraints).not.toHaveBeenCalled();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('apaga e libera se a captura falhar', async () => {
    const capture = await openCameraAfterRender();
    await turnOnTorch();
    mockCamera.frameError = new Error('falha simulada');
    await fireEvent.press(capture);
    await screen.findByRole('alert');
    expectTorchReleased(mockCamera.tracks[0]);
    expect(released()).toBe(true);
    expect(logError).not.toHaveBeenCalled();
  });

  it.each(['Cancelar', 'visibilitychange', 'pagehide', 'saída da rota', 'desmontagem', 'epoch'] as const)(
    'apaga e libera ao interromper a captura (%s)', async event => {
      const { unmount, rerender } = await render(view());
      await openCamera();
      await turnOnTorch();
      switch (event) {
        case 'Cancelar':
          await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
          break;
        case 'visibilitychange':
          await act(() => {
            (document as unknown as { visibilityState: string }).visibilityState = 'hidden';
            document.dispatchEvent(new Event(event));
          });
          break;
        case 'pagehide':
          await act(() => { window.dispatchEvent(new Event(event)); });
          break;
        case 'saída da rota':
          mockIsFocused = false;
          await rerender(view());
          break;
        case 'desmontagem':
          await unmount();
          break;
        case 'epoch':
          signInAs('alice-synthetic', 2);
          await rerender(view());
          break;
      }
      expectTorchReleased(mockCamera.tracks[0]);
      expect(released()).toBe(true);
      expect(mockAdd).not.toHaveBeenCalled();
    },
  );

  it.each(['resolvido', 'rejeitado'])('descarta comando tardio (%s) de outra tentativa', async outcome => {
    let finish!: () => void;
    mockCamera.applyTorch.mockImplementationOnce(() => new Promise((resolve, reject) => {
      finish = outcome === 'resolvido' ? resolve : () => reject(new Error('resposta tardia simulada'));
    }));
    await openCameraAfterRender();
    await fireEvent.press(screen.getByRole('button', { name: TORCH_ON }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expectTorchReleased(mockCamera.tracks[0]);
    await openCamera();
    await act(() => finish());
    expect(screen.getByRole('button', { name: TORCH_ON })).toBeOnTheScreen();
    expect(screen.queryByText(/torch-apply-failed/)).toBeNull();
    expect(mockCamera.tracks[1].applyConstraints).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it('apaga após 60 s e mantém a câmera disponível para capturar', async () => {
    jest.useFakeTimers();
    await openCameraAfterRender();
    await turnOnTorch();
    await act(() => jest.advanceTimersByTimeAsync(59_999));
    expect(mockCamera.tracks[0].isTorchOn).toBe(true);
    await act(() => jest.advanceTimersByTimeAsync(1));
    expect(mockCamera.tracks[0].isTorchOn).toBe(false);
    expect(mockCamera.tracks[0].readyState).toBe('live');
    expect(screen.getByRole('button', { name: TORCH_ON })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Capturar' })).toBeEnabled();
  });

  it('encerra o track quando o navegador não responde ao comando', async () => {
    jest.useFakeTimers();
    mockCamera.applyTorch.mockImplementationOnce(() => new Promise(() => undefined));
    await openCameraAfterRender();
    await fireEvent.press(screen.getByRole('button', { name: TORCH_ON }));
    await act(() => jest.advanceTimersByTimeAsync(5_000));
    expect(released()).toBe(true);
    expectTorchReleased(mockCamera.tracks[0]);
    expect(screen.getByRole('alert')).toHaveTextContent(/Código: torch-apply-failed/);
  });
});

async function openCameraAfterRender() {
  await render(view());
  return openCamera();
}
