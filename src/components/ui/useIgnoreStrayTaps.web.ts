import { useEffect } from 'react';

/** Cobre um toque duplo lento, sem atrapalhar quem toca depressa em lugares diferentes. */
const DOUBLE_TAP_MS = 500;
const SAME_PLACE_PX = 24;

const controlOf = (target: EventTarget | null) => (target instanceof Element ? target.closest('[role],a,button,input,textarea') : null);

/**
 * Ignora o segundo toque de um toque duplo quando o primeiro trocou o que está naquele ponto: ele abriria ou
 * fecharia algo que a pessoa nem viu. No mesmo controle, cada toque continua valendo.
 */
export function useIgnoreStrayTaps(): void {
  useEffect(() => {
    let last: { control: Element | null; x: number; y: number; time: number } | null = null;

    const handleClick = (event: MouseEvent) => {
      // Pelo teclado, e nos cliques feitos pelo app, não há lugar.
      if (!event.isTrusted || event.detail === 0) return;
      const { clientX: x, clientY: y, timeStamp: time } = event;
      const control = controlOf(event.target);
      const isStray = last !== null && last.control !== null && control !== last.control
        && time - last.time < DOUBLE_TAP_MS && Math.hypot(x - last.x, y - last.y) < SAME_PLACE_PX;
      if (isStray) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      last = { control, x, y, time };
    };

    // Quem digitou entre os dois toques já viu o que apareceu.
    const handleInput = () => {
      last = null;
    };

    window.addEventListener('click', handleClick, true);
    window.addEventListener('input', handleInput, true);
    return () => {
      window.removeEventListener('click', handleClick, true);
      window.removeEventListener('input', handleInput, true);
    };
  }, []);
}
