import { logError } from '@/lib/logger';

/** Baixar e guardar o app disputa processador e rede com a própria abertura. */
const START_DELAY_MS = 10_000;

/**
 * Faz a Web abrir sem internet (`public/app-sw.js`). Navegador sem suporte ou modo privado segue como antes.
 *
 * Só um service worker vale por endereço: se os lembretes da Web voltarem, o `firebase-messaging-sw.js`
 * tomaria o lugar deste, e os dois terão de virar um.
 */
export function registerAppShell(): (() => void) | undefined {
  // Em desenvolvimento, uma página guardada esconderia a mudança que se quer ver.
  if (__DEV__ || !('serviceWorker' in navigator)) return undefined;
  const timer = setTimeout(() => {
    navigator.serviceWorker.register('/app-sw.js').catch((error: unknown) => logError('app.offline', error));
  }, START_DELAY_MS);
  return () => clearTimeout(timer);
}
