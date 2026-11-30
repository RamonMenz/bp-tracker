const TORCH_LIMIT_MS = 60_000;
const COMMAND_LIMIT_MS = 5_000;

export type PhotoTorchIssue = 'torch-missing' | 'torch-apply-failed';
export interface PhotoTorchState {
  status: 'available' | 'on' | PhotoTorchIssue;
  isPending: boolean;
}

function hasTorch(track: MediaStreamTrack | undefined): boolean {
  try {
    // Image Capture estende as interfaces DOM. `false` significa que a fonte não oferece luz.
    const capabilities: (MediaTrackCapabilities & { torch?: boolean }) | undefined = track?.getCapabilities?.();
    return capabilities?.torch === true;
  } catch {
    return false;
  }
}

async function applyTorch(track: MediaStreamTrack, torch: boolean): Promise<void> {
  const constraint: MediaTrackConstraintSet & { torch: boolean } = { torch };
  await track.applyConstraints({ advanced: [constraint] });
}

/** Uma luz por track, com o mesmo tempo de vida da tentativa de captura. */
export function createPhotoTorch(track: MediaStreamTrack | undefined, onChange: () => void, releaseCamera: () => void) {
  let state: PhotoTorchState = { status: hasTorch(track) ? 'available' : 'torch-missing', isPending: false };
  let isClosed = false;
  let mayBeOn = false;
  let autoOff: ReturnType<typeof setTimeout> | undefined;
  let watchdog: ReturnType<typeof setTimeout> | undefined;

  function publish(status: PhotoTorchState['status'], isPending = false) {
    state = { status, isPending };
    onChange();
  }

  async function toggle() {
    if (!track || isClosed || state.isPending || (state.status !== 'available' && state.status !== 'on')) return;
    const turnOn = state.status === 'available';
    clearTimeout(autoOff);
    mayBeOn = true;
    watchdog = setTimeout(() => {
      publish('torch-apply-failed');
      // Sem resposta, a luz pode estar acesa. A liberação síncrona invalida o comando.
      releaseCamera();
    }, COMMAND_LIMIT_MS);
    publish(state.status, true);
    if (isClosed) return;
    try {
      await applyTorch(track, turnOn);
    } catch {
      if (isClosed) return;
      clearTimeout(watchdog);
      mayBeOn = !turnOn;
      publish('torch-apply-failed');
      if (mayBeOn) releaseCamera();
      return;
    }
    if (isClosed) return;
    clearTimeout(watchdog);
    mayBeOn = turnOn;
    if (turnOn) autoOff = setTimeout(() => { void toggle(); }, TORCH_LIMIT_MS);
    publish(turnOn ? 'on' : 'available');
  }

  function close() {
    isClosed = true;
    clearTimeout(autoOff);
    clearTimeout(watchdog);
    if (track && mayBeOn) {
      // Pede para apagar antes de stop(). Não espera a API: o track será encerrado mesmo se
      // o navegador rejeitar o comando ou nunca responder, inclusive com um comando em curso.
      void applyTorch(track, false).catch(() => undefined);
    }
  }

  return { get state() { return state; }, toggle, close };
}
