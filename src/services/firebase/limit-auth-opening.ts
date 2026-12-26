import type { Auth } from 'firebase/auth';

import { logError } from '@/lib/logger';

/**
 * Ao abrir, o SDK confere no servidor a conta guardada antes de avisar que há alguém conectado, e espera
 * até 30 s na Web e 60 s no Android. Sem rede a falha é imediata; com sinal fraco, o app ficaria esse
 * tempo todo em "Carregando". Não há opção para esse prazo, mas o SDK usa 5 s quando `navigator.onLine` é
 * `false` (no React Native, só se `navigator.connection` também existir). Aqui isso vale até a abertura
 * terminar. Estourado o prazo, ele faz o mesmo que sem rede: mantém a conta.
 *
 * Limitar só o `fetch` não basta: antes dele o SDK espera o token do App Check, que também usa a rede.
 * Chamar logo depois de criar a instância do Auth, no mesmo passo síncrono.
 */
export function limitAuthOpening(auth: Auth): void {
  if (typeof navigator === 'undefined') return;
  const overrides: PropertyDescriptorMap = { onLine: { configurable: true, value: false } };
  if (!('connection' in navigator)) overrides.connection = { configurable: true, value: undefined };
  try {
    Object.defineProperties(navigator, overrides);
  } catch {
    // Sem o limite o app ainda abre, só que mais devagar com sinal fraco.
    logError('auth.limitOpening', new Error('navigator-not-configurable'));
    return;
  }

  void auth.authStateReady().finally(() => {
    // Devolve o valor real, que no navegador vem do protótipo.
    for (const name of Object.keys(overrides)) Reflect.deleteProperty(navigator, name);
  });
}
