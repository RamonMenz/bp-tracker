import type { RefObject } from 'react';
import type { View } from 'react-native';

/**
 * Leva o foco a um botão depois do Enter num campo. O adiamento evita que esse mesmo Enter já
 * aperte o botão: salvar continua sendo um gesto à parte.
 */
export function focusOnWeb(target: RefObject<View | null>): void {
  setTimeout(() => target.current?.focus(), 0);
}

/**
 * Devolve o foco quando ele se perdeu: o navegador o larga se o controle em uso some ou é desativado, e
 * quem usa teclado ou leitor de tela fica sem lugar na página. Se já houver algo com o foco, não mexe.
 */
export function focusOnWebIfLost(target: RefObject<View | HTMLElement | null>): void {
  setTimeout(() => {
    const current = document.activeElement;
    // O navegador só larga o que foi escondido ou desativado no próximo desenho da tela.
    const isLost = current === null || current === document.body || current.matches(':disabled')
      || current.getClientRects().length === 0;
    if (!isLost) return;
    // Sem rolar: quem usa o mouse ou o dedo pode estar olhando outra parte da tela.
    (target.current as unknown as HTMLElement | null)?.focus({ preventScroll: true });
  }, 0);
}
