// EXPERIMENTAL — entrada por fotografia em HOMOLOGAÇÃO, atrás de EXPO_PUBLIC_WEB_PHOTO_ENABLED
// (desligada por padrão). O H-seg é abordagem candidata, FORA da decisão técnica congelada, e
// aguarda a orientadora (P02/P106/P048). Este arquivo NÃO adota o H-seg como motor final.
//
// Único módulo de src/ autorizado a importar o domínio do leitor (lista explícita em
// src/domain/seven-segment/not-enabled.test.ts). É o adaptador de borda: guia, recorte em canvas
// na memória e conversão para tons de cinza. O algoritmo congelado é chamado como está.
// Sem worker, rede, arquivo, IndexedDB, Cache ou localStorage. A câmera é encerrada antes da leitura.
import type { CandidateSet } from '@/domain/assisted-entry';
import {
  decodeSevenSegment, type GrayImage, SEVEN_SEGMENT_TEMPLATES, type SevenSegmentDevice, toCandidateSet,
} from '@/domain/seven-segment/decode-seven-segment';

import { PhotoCaptureError, PHOTO_MESSAGES, type PhotoCaptureCode } from './photo-capture-contract';
import { WebPhotoResources } from './web-photo-resources';
import { createPhotoTorch, type PhotoTorchState } from './web-photo-torch.web';

export type PhotoDevice = SevenSegmentDevice;

const DEVICE_LABELS: Record<PhotoDevice, string> = {
  gtech: 'G-Tech BSPII',
  generic: 'Aparelho de braço genérico (SYS/DIA/PUL à direita)',
};
/** Só os modelos com gabarito no H-seg v2; modelo sem gabarito não é lido. */
export const PHOTO_DEVICES: readonly { id: PhotoDevice; label: string }[] =
  (Object.keys(SEVEN_SEGMENT_TEMPLATES) as PhotoDevice[]).map(id => ({ id, label: DEVICE_LABELS[id] }));

/** Mensagens fixas. Nenhuma inclui exceção, pixels ou valores. */
export const PHOTO_HSEG_MESSAGES: Record<PhotoCaptureCode, string> = {
  ...PHOTO_MESSAGES,
  unsupported: 'Câmera indisponível neste navegador. Use HTTPS e um navegador com câmera, ou o registro manual.',
  'engine-failed': 'Não foi possível ler esta fotografia. Tire outra fotografia ou use o registro manual.',
  timeout: 'Tempo esgotado. A tentativa foi encerrada; nada foi salvo.',
};

// Geometria igual à da demo (demos/web-capture/seven-segment/guide.ts), que o produto não importa.
/** Largura do LCD retificado entregue ao decodificador. */
export const LCD_WIDTH = 400;
/** Proporção altura/largura do LCD por modelo. */
export const LCD_ASPECT: Record<PhotoDevice, number> = { gtech: 1.35, generic: 1.3 };

export interface Rect { x: number; y: number; width: number; height: number }

/** Guia centralizada, com a proporção do LCD do modelo, em pixels do quadro da câmera. */
export function guideRect(frameWidth: number, frameHeight: number, device: PhotoDevice): Rect {
  let width = 0.5 * frameWidth;
  let height = width * LCD_ASPECT[device];
  if (height > 0.9 * frameHeight) {
    height = 0.9 * frameHeight;
    width = height / LCD_ASPECT[device];
  }
  return { x: (frameWidth - width) / 2, y: (frameHeight - height) / 2, width, height };
}

/** Recorta a guia já retificada para LCD_WIDTH, converte para cinza (BT.601) e zera o canvas. */
function cropToGray(source: CanvasImageSource, area: Rect, canvas: HTMLCanvasElement): GrayImage {
  const height = Math.round(LCD_WIDTH * area.height / area.width);
  canvas.width = LCD_WIDTH;
  canvas.height = height;
  try {
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new PhotoCaptureError('frame-failed');
    context.drawImage(source, area.x, area.y, area.width, area.height, 0, 0, LCD_WIDTH, height);
    const pixels = context.getImageData(0, 0, LCD_WIDTH, height);
    const rgba = pixels.data;
    const data = new Uint8Array(LCD_WIDTH * height);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.round(0.299 * rgba[4 * i] + 0.587 * rgba[4 * i + 1] + 0.114 * rgba[4 * i + 2]);
    }
    rgba.fill(0);
    return { width: LCD_WIDTH, height, data };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export type PhotoHsegPhase = 'idle' | 'permission' | 'ready' | 'reading' | 'closing' | 'reviewing' | 'cancelled' | 'failed';
export interface PhotoHsegState { phase: PhotoHsegPhase; issue: PhotoCaptureCode | null; torch: PhotoTorchState | null }

export interface PhotoHsegEnvironment {
  getUserMedia(): Promise<MediaStream>;
  makeCanvas(): HTMLCanvasElement;
  cameraAvailable(): boolean;
  now(): number;
}
const browser: PhotoHsegEnvironment = {
  getUserMedia: () => navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false,
  }),
  makeCanvas: () => document.createElement('canvas'),
  cameraAvailable: () => Boolean(globalThis.isSecureContext && navigator.mediaDevices?.getUserMedia),
  now: () => Date.now(),
};
const BUSY = new Set<PhotoHsegPhase>(['permission', 'ready', 'reading', 'closing']);
const errorName = (error: unknown) => (error && typeof error === 'object' && 'name' in error ? String(error.name) : '');
// Exclusão global: uma só câmera aberta por vez, inclusive entre montagens da tela.
let owner: object | null = null;

export function isPhotoHsegBusy(phase: PhotoHsegPhase): boolean { return BUSY.has(phase); }

/** Câmera só por ação explícita; um quadro por tentativa; resposta tardia após cancelar é descartada. */
export function createPhotoHsegSession(video: () => HTMLVideoElement | null, onState: (state: PhotoHsegState) => void,
  onCandidates: (candidates: CandidateSet) => void, environment: PhotoHsegEnvironment = browser) {
  let state: PhotoHsegState = { phase: 'idle', issue: null, torch: null };
  let resource: WebPhotoResources | null = null;
  let shutter: (() => void) | null = null;
  let torch: ReturnType<typeof createPhotoTorch> | null = null;
  let completion = Promise.resolve();
  let disposed = false;
  function emit(phase: PhotoHsegPhase, issue: PhotoCaptureCode | null = null) {
    const lightState = torch?.state ?? null;
    state = { phase, issue, torch: phase === 'ready' || lightState?.status === 'torch-apply-failed' ? lightState : null };
    if (!disposed) onState(state);
  }
  async function frame(scope: WebPhotoResources, device: PhotoDevice): Promise<{ gray: GrayImage; capturedAtMs: number }> {
    const attempt = scope.attempt;
    if (!environment.cameraAvailable()) throw new PhotoCaptureError('unsupported');
    const element = video();
    if (!element) throw new PhotoCaptureError('camera-failed');
    emit('permission');
    const opening = environment.getUserMedia().catch((error: unknown) => {
      throw new PhotoCaptureError(['NotAllowedError', 'SecurityError'].includes(errorName(error)) ? 'permission-denied' : 'device-unavailable');
    });
    scope.trackOpening(opening);
    const stream = await attempt.wait(opening, 30000);
    attempt.check();
    let stopped = false;
    let light: ReturnType<typeof createPhotoTorch> | null = null;
    const closeVideo = () => {
      if (stopped) return;
      stopped = true;
      light?.close();
      scope.stopStream(stream);
      element.pause();
      element.srcObject = null;
    };
    scope.own(closeVideo);
    element.srcObject = stream;
    await attempt.wait(element.play(), 10000);
    light = createPhotoTorch(stream.getVideoTracks()[0], () => emit('ready'), () => attempt.cancel());
    torch = light;
    const capture = new Promise<void>(resolve => { shutter = resolve; });
    emit('ready');
    await attempt.wait(capture, 120000);
    attempt.check();
    const capturedAtMs = environment.now(); // data/hora inicial da revisão = instante da captura
    const { videoWidth, videoHeight } = element;
    if (!videoWidth || !videoHeight) throw new PhotoCaptureError('frame-failed');
    const canvas = environment.makeCanvas();
    scope.own(() => { canvas.width = 0; canvas.height = 0; });
    const gray = cropToGray(element, guideRect(videoWidth, videoHeight, device), canvas);
    closeVideo(); // não manter a câmera aberta durante a leitura
    return { gray, capturedAtMs };
  }
  async function run(scope: WebPhotoResources, device: PhotoDevice) {
    const attempt = scope.attempt;
    let candidates: CandidateSet | null = null;
    let issue: PhotoCaptureCode | null = null;
    try {
      const { gray, capturedAtMs } = await frame(scope, device);
      try {
        emit('reading');
        await new Promise(resolve => setTimeout(resolve, 0)); // deixa "Lendo os valores…" aparecer
        attempt.check();
        const fields = decodeSevenSegment(gray, device);
        attempt.check();
        candidates = toCandidateSet(fields, capturedAtMs);
      } finally {
        gray.data.fill(0);
      }
    } catch (error) {
      // O erro bruto não sai daqui: só o código fixo.
      issue = error instanceof PhotoCaptureError ? error.code : 'engine-failed';
    } finally {
      const cancelled = attempt.signal.aborted || disposed;
      shutter = null;
      emit('closing');
      const released = await scope.close();
      if (!released) emit('failed', 'cleanup-failed');
      else if (cancelled) emit('cancelled', issue === 'timeout' ? 'timeout' : 'cancelled');
      else if (issue) emit('failed', issue);
      else if (candidates) {
        emit('reviewing');
        if (!disposed) onCandidates(candidates);
      }
      if (resource === scope) {
        resource = null;
        torch = null;
      }
    }
  }
  function start(device: PhotoDevice): boolean {
    if (disposed || BUSY.has(state.phase)) return false;
    if (owner) { emit('failed', 'resource-busy'); return false; }
    const ticket = {};
    owner = ticket;
    resource = new WebPhotoResources(() => { if (owner === ticket) owner = null; });
    completion = run(resource, device);
    return true;
  }
  function capture(): boolean {
    if (disposed || state.phase !== 'ready' || !shutter) return false;
    const resolve = shutter;
    shutter = null;
    resolve();
    return true;
  }
  function toggleTorch() {
    if (!disposed && state.phase === 'ready' && shutter) void torch?.toggle();
  }
  function cancel() {
    resource?.attempt.cancel();
    shutter = null;
    if (!BUSY.has(state.phase)) emit('cancelled', 'cancelled');
    return completion;
  }
  function dispose() {
    disposed = true;
    void cancel();
  }
  return { start, capture, toggleTorch, cancel, dispose, settled: () => completion };
}
