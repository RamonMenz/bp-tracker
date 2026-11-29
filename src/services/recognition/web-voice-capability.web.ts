import type { LocalWebSpeechConstructor } from './web-voice.web';

interface LocalModelOptions { langs: ['pt-BR']; processLocally: true }

export const localModelOptions = (): LocalModelOptions => ({ langs: ['pt-BR'], processLocally: true });

export const WEB_VOICE_MODEL_MESSAGES = {
  installing: 'Instalando o pacote local de português (Brasil)…',
  installed: 'Pacote pt-BR local pronto. Toque para verificar e começar a fala.',
  'install-failed': 'Não foi possível preparar o pacote pt-BR local. Verifique novamente ou use o registro manual.',
  'install-timeout': 'O tempo de instalação do pacote pt-BR expirou. Verifique novamente ou use o registro manual.',
  'install-cancelled': 'Espera pela instalação cancelada. O navegador pode continuar baixando o pacote.',
} as const;
export type WebVoiceModelState = keyof typeof WEB_VOICE_MODEL_MESSAGES;
type ModelAvailability = 'available' | 'downloadable' | 'downloading' | 'language-unverified';

export type WebVoiceCapability = {
  code: ModelAvailability | 'insecure-context' | 'api-unavailable' | 'process-locally-unavailable';
  installTarget?: LocalWebSpeechConstructor;
};

type InstallationResult = {
  state: Exclude<WebVoiceModelState, 'installing'>;
  capability?: WebVoiceCapability;
};

const MODEL_INSTALL_TIMEOUT_MS = 120_000;
// O navegador pode continuar o download mesmo depois do cancelamento da espera.
const pendingModelInstalls = new WeakSet<LocalWebSpeechConstructor>();

export function browserSpeechConstructor(): LocalWebSpeechConstructor | undefined {
  const host = globalThis as typeof globalThis & {
    SpeechRecognition?: LocalWebSpeechConstructor;
    webkitSpeechRecognition?: LocalWebSpeechConstructor;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition;
}

async function modelAvailability(Speech: LocalWebSpeechConstructor): Promise<ModelAvailability> {
  try {
    const value = await Speech.available?.(localModelOptions());
    if (value === 'available' || value === 'downloadable' || value === 'downloading') return value;
  } catch {
    return 'language-unverified';
  }
  return 'language-unverified';
}

/** Pré-verificação passiva. A tentativa de captura ainda precisa validar a instância. */
export async function checkLocalWebVoice(): Promise<WebVoiceCapability> {
  try {
    if (globalThis.isSecureContext !== true) return { code: 'insecure-context' };
    const Speech = browserSpeechConstructor();
    if (!Speech) return { code: 'api-unavailable' };
    if (!('processLocally' in Speech.prototype)) return { code: 'process-locally-unavailable' };
    return modelCapability(await modelAvailability(Speech), Speech);
  } catch {
    return { code: 'language-unverified' };
  }
}

function modelCapability(code: ModelAvailability, Speech: LocalWebSpeechConstructor): WebVoiceCapability {
  if (code === 'downloadable') {
    if (pendingModelInstalls.has(Speech)) return { code: 'downloading' };
    if (canInstallLocalModel(Speech)) return { code, installTarget: Speech };
  }
  return { code };
}

export function canInstallLocalModel(Speech: LocalWebSpeechConstructor): boolean {
  try {
    return !pendingModelInstalls.has(Speech) && typeof Speech.install === 'function' && typeof Speech.available === 'function';
  } catch {
    return false;
  }
}

/** Chamar diretamente no gesto do usuário, com o construtor que ofereceu o pacote. */
export function startLocalModelInstallation(Speech: LocalWebSpeechConstructor, isCurrent: () => boolean) {
  function canContinue(): boolean {
    try { return isCurrent(); } catch { return false; }
  }
  if (!canInstallLocalModel(Speech) || !canContinue()) return null;
  const controller = new AbortController();
  const { signal } = controller;
  pendingModelInstalls.add(Speech);

  const installAndVerify = async (): Promise<InstallationResult> => {
    let installed: boolean;
    try {
      installed = await Speech.install!(localModelOptions()) === true;
    } catch {
      installed = false;
    } finally {
      pendingModelInstalls.delete(Speech);
    }
    if (signal.aborted || !canContinue()) return { state: 'install-cancelled' };
    const availability = await modelAvailability(Speech);
    if (signal.aborted || !canContinue()) return { state: 'install-cancelled' };
    return { state: installed && availability === 'available' ? 'installed' : 'install-failed',
      capability: modelCapability(availability, Speech) };
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = new Promise<InstallationResult>(resolve => {
    signal.addEventListener('abort', () => resolve({ state: 'install-cancelled' }), { once: true });
    timer = setTimeout(() => {
      resolve({ state: 'install-timeout' });
      controller.abort();
    }, MODEL_INSTALL_TIMEOUT_MS);
  });
  const result = Promise.race([stop, installAndVerify()]).finally(() => clearTimeout(timer));
  return { result, cancel: () => controller.abort() };
}
