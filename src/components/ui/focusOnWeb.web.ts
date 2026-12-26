import type { RefObject } from 'react';
import type { View } from 'react-native';

/**
 * Leva o foco a um botão depois do Enter num campo. O adiamento evita que esse mesmo Enter já
 * aperte o botão: salvar continua sendo um gesto à parte.
 */
export function focusOnWeb(target: RefObject<View | null>): void {
  setTimeout(() => target.current?.focus(), 0);
}
