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

import type { UseSessionResult } from '@/features/auth/useSession';
import { ConsentGateContext } from '@/features/privacy/useConsentGate';
import { addReading } from '@/features/readings/readings.repo';
import { logError } from '@/lib/logger';

import { PhotoEntry } from './PhotoEntry.web';

type Device = 'gtech' | 'generic';
const mockExpoExtra: { webPhotoEnabled?: boolean } = {};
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
jest.mock('./loadPhotoRegistration.web', () => ({
  loadPhotoRegistration: async () => {
    mockLoadRegistration();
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
interface SimulatedTrack { stop: jest.Mock; readyState: 'live' | 'ended' }
interface SimulatedCanvas { width: number; height: number; getContext: () => unknown }
const mockCamera = {
  scene: { device: 'gtech' as Device, values: ['120', '80', '72'] as [string, string, string] },
  frameError: null as Error | null,
  tracks: [] as SimulatedTrack[],
  canvases: [] as SimulatedCanvas[],
  video: null as unknown as HTMLVideoElement,
  environment: {
    getUserMedia: jest.fn(async () => {
      const track: SimulatedTrack = { readyState: 'live', stop: jest.fn(() => { track.readyState = 'ended'; }) };
      mockCamera.tracks.push(track);
      return { getTracks: () => [track] } as unknown as MediaStream;
    }),
    makeCanvas: () => {
      const canvas: SimulatedCanvas = {
        width: 0, height: 0,
        getContext: () => ({
          drawImage: jest.fn(),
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
function view(hasConsent = true) {
  return <ConsentGateContext.Provider value={{ hasConsent, getHasConsent: () => hasConsent }}>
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

beforeEach(() => {
  jest.clearAllMocks();
  delete mockExpoExtra.webPhotoEnabled;
  mockIsFocused = true;
  signInAs('alice-synthetic', 1);
  mockAdd.mockResolvedValue('reading-synthetic');
  mockCamera.scene = { device: 'gtech', values: ['120', '80', '72'] };
  mockCamera.frameError = null;
  mockDecoder.real = false;
  mockDecoder.calls = [];
  mockCamera.tracks = [];
  mockCamera.canvases = [];
  mockCamera.video = simulatedVideo() as unknown as HTMLVideoElement;
  mockCamera.environment.cameraAvailable.mockReturnValue(true);
  replaceGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }));
  replaceGlobal('window', new EventTarget());
});

afterEach(() => {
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

  it('UX · modelo escolhido antes da câmera; com a câmera aberta, o visor mostra só sair, modelo, estado e obturador', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    await render(view());
    await fireEvent.press(await screen.findByRole('button', { name: ENTRY }));
    await fireEvent.press(await screen.findByRole('radio', { name: /genérico/ }));
    // Privacidade em uma linha, detalhe recolhível; o aviso experimental segue visível.
    expect(screen.getByText(LABEL)).toBeOnTheScreen();
    expect(screen.queryByText(/não é o leitor definitivo/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Como a fotografia é lida' }));
    expect(screen.getByText(/não é o leitor definitivo/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir câmera' }));
    expect(await screen.findByRole('button', { name: 'Capturar' })).toBeOnTheScreen();
    expect(screen.queryByRole('radio', { name: 'G-Tech BSPII' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Abrir câmera' })).toBeNull();
    expect(screen.getByText(/Modelo: Aparelho de braço genérico/)).toBeOnTheScreen();
    expect(screen.getByText(LABEL)).toBeOnTheScreen();
    expect(screen.getByText('Encaixe as bordas do visor na guia e toque em Capturar.').props.accessibilityLiveRegion).toBe('polite');
    expect(screen.getAllByRole('button', { name: 'Cancelar' })).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(released()).toBe(true);
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('DECODIFICAÇÃO REAL · lê, revisa, confirma uma única vez com origem photo e a data da captura, e libera a câmera', async () => {
    mockExpoExtra.webPhotoEnabled = true;
    mockDecoder.real = true;
    let acknowledge!: (id: string) => void;
    mockAdd.mockImplementationOnce(() => new Promise(resolve => { acknowledge = resolve; }));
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

    await fireEvent.changeText(screen.getByLabelText('Sistólica'), '135');
    await fireEvent.press(confirm);
    await fireEvent.press(confirm);
    expect(mockAdd).toHaveBeenCalledTimes(1);
    expect(mockAdd).toHaveBeenCalledWith('alice-synthetic', {
      systolic: 135, diastolic: 80, pulse: 72, note: null,
      measuredAt: new Date(CAPTURE_INSTANT), source: 'photo', sessionReadings: null,
    });
    expect(onSaved).not.toHaveBeenCalled();
    await act(() => acknowledge('reading-synthetic'));
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 'reading-synthetic', systolic: 135 }));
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
    expect(await screen.findByText(/Nenhum valor foi lido com segurança/, {}, SLOW)).toBeOnTheScreen();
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
    let acknowledge!: (id: string) => void;
    mockAdd.mockImplementationOnce(() => new Promise(resolve => { acknowledge = resolve; }));
    const { rerender } = await render(view());
    await fireEvent.press(await captured());
    expect(mockAdd).toHaveBeenCalledTimes(1);
    mockIsFocused = false;
    await rerender(view());
    await act(() => acknowledge('late'));
    expect(screen.queryByLabelText('Sistólica')).toBeNull();
    expect(onSaved).not.toHaveBeenCalled();
  });
});
