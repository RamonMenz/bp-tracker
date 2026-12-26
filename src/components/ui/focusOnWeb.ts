import type { RefObject } from 'react';
import type { View } from 'react-native';

/** No Android, "concluído" só recolhe o teclado: o foco por botões é coisa de teclado físico, na Web. */
export function focusOnWeb(_target: RefObject<View | null>): void {}
