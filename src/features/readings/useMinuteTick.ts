import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

const MINUTE_MS = 60_000;

/**
 * Chama `onTick` a cada virada de minuto e ao voltar para o app, enquanto `isActive`.
 *
 * Um timer só, marcado para a hora certa, não basta: com o aparelho dormindo ele não anda, e um computador que
 * dorme com o site à vista não avisa a página ao acordar.
 */
export function useMinuteTick(onTick: () => void, isActive = true): void {
  const latest = useRef(onTick);
  useEffect(() => { latest.current = onTick; });

  useEffect(() => {
    if (!isActive) return undefined;
    let timer: ReturnType<typeof setTimeout>;

    function waitForNextMinute(): void {
      clearTimeout(timer);
      timer = setTimeout(tick, MINUTE_MS - (Date.now() % MINUTE_MS));
    }

    function tick(): void {
      latest.current();
      waitForNextMinute();
    }

    waitForNextMinute();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [isActive]);
}
