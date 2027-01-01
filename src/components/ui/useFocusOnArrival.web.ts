import { useEffect, useRef, type RefObject } from 'react';
import type { View } from 'react-native';

import { focusOnWebIfLost } from './focusOnWeb';

/** Cerca de 1 s. */
const MAX_FRAMES = 60;

/** O conteúdo principal em que o elemento está; a barra de abas e os diálogos ficam fora. */
const screenOf = (element: unknown) => (element as HTMLElement | null)?.closest('main,[role=main]') ?? null;

/**
 * Ao chegar numa tela, o controle que trouxe a pessoa já sumiu, e o navegador larga o foco. Ele vai para o
 * título ou, na volta, para o controle em que a pessoa estava ao chamar `leaveFromHere`.
 */
export function useFocusOnArrival(title: RefObject<View | null>, isHere = true): { leaveFromHere: () => void } {
  const origin = useRef<HTMLElement | null>(null);

  useEffect(() => {
    // Ao abrir a página, o começo é do navegador e do leitor de tela.
    if (!isHere || !navigator.userActivation?.hasBeenActive) return undefined;
    const last = origin.current;
    origin.current = null;
    const target = last?.isConnected ? { current: last } : title;
    let frame = 0;
    let attempts = 0;

    const arrive = () => {
      // Escondido, ele não aceita o foco: esta tela pode ainda estar aparecendo.
      const isHidden = (target.current as unknown as HTMLElement | null)?.getClientRects().length === 0;
      if (isHidden && attempts < MAX_FRAMES) {
        attempts += 1;
        frame = requestAnimationFrame(arrive);
        return;
      }
      // E a anterior, ainda sumindo, com o foco nela.
      const active = document.activeElement as HTMLElement | null;
      const left = screenOf(active);
      if (left !== null && left !== screenOf(target.current)) active?.blur();
      focusOnWebIfLost(target);
    };
    arrive();
    return () => cancelAnimationFrame(frame);
  }, [title, isHere]);

  return { leaveFromHere: () => { origin.current = document.activeElement as HTMLElement | null; } };
}
