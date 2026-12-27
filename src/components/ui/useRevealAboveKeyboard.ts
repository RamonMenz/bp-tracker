import { useEffect, type RefObject } from 'react';
import { Keyboard, type View } from 'react-native';

import { revealAboveKeyboard, type ScrollArea } from './revealAboveKeyboard';

/** A tela ainda se ajusta ao teclado quando o Android avisa que ele abriu. */
const LAYOUT_DELAY_MS = 100;

/**
 * Enquanto `isReady`, mantém `target` à vista com o teclado aberto: quem acabou de digitar toca em Salvar
 * sem precisar fechar o teclado antes.
 */
export function useRevealAboveKeyboard(area: ScrollArea | null, target: RefObject<View | null>, isReady: boolean): void {
  useEffect(() => {
    console.warn(`REVELA pronto=${isReady} area=${area !== null} teclado=${Keyboard.isVisible()}`);
    if (!isReady || area === null) return undefined;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const reveal = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void revealAboveKeyboard(area, target.current), LAYOUT_DELAY_MS);
    };
    // Sem perguntar se o teclado está aberto: dentro de um pop-up, o React Native no Android não sabe dizer.
    // Sem campo em uso, nada rola.
    reveal();
    const subscription = Keyboard.addListener('keyboardDidShow', reveal);

    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [area, target, isReady]);
}
