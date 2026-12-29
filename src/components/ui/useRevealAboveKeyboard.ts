import { useEffect, type RefObject } from 'react';
import type { View } from 'react-native';

import { isKeyboardOpen, onKeyboardShow } from './keyboard-area';
import { revealAboveKeyboard, type ScrollArea } from './revealAboveKeyboard';

/** A tela ainda se ajusta ao teclado quando chega o aviso de que ele abriu. */
const LAYOUT_DELAY_MS = 100;

/**
 * Enquanto `isReady`, mantém `target` à vista com o teclado aberto: quem acabou de digitar toca em Salvar
 * sem precisar fechar o teclado antes.
 */
export function useRevealAboveKeyboard(area: ScrollArea | null, target: RefObject<View | null>, isReady: boolean): void {
  useEffect(() => {
    if (!isReady || area === null) return undefined;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const reveal = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void revealAboveKeyboard(area, target.current), LAYOUT_DELAY_MS);
    };
    if (isKeyboardOpen()) reveal();
    const unsubscribe = onKeyboardShow(reveal);

    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [area, target, isReady]);
}
