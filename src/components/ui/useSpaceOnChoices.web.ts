import { useEffect } from 'react';

const CHOICES = '[role=checkbox],[role=radio],[role=switch]';

/** Espaço marca caixas e opções, como em qualquer página. O react-native-web só o aceita em botões. */
export function useSpaceOnChoices(): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const { target } = event;
      if (event.key !== ' ' || !(target instanceof HTMLElement) || !target.matches(CHOICES) || target.matches('button,input')) return;
      // Sem isto, a página também rolaria.
      event.preventDefault();
      if (!event.repeat) target.click();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);
}
