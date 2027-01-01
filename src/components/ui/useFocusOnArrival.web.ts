import { useEffect, useRef, type RefObject } from 'react';
import type { View } from 'react-native';

import { focusOnWebIfLost } from './focusOnWeb';

/**
 * Ao chegar numa tela, o controle que trouxe a pessoa já sumiu, e o navegador larga o foco. Ele vai para o
 * título ou, na volta, para o controle em que a pessoa estava ao chamar `leaveFromHere`.
 */
export function useFocusOnArrival(title: RefObject<View | null>, isHere = true): { leaveFromHere: () => void } {
  const origin = useRef<HTMLElement | null>(null);

  useEffect(() => {
    // Ao abrir a página, o começo é do navegador e do leitor de tela.
    if (!isHere || !navigator.userActivation?.hasBeenActive) return;
    const last = origin.current;
    origin.current = null;
    focusOnWebIfLost(last?.isConnected ? { current: last } : title);
  }, [title, isHere]);

  return { leaveFromHere: () => { origin.current = document.activeElement as HTMLElement | null; } };
}
