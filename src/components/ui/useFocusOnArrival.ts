import type { RefObject } from 'react';
import type { View } from 'react-native';

/** Só na Web: no Android, quem cuida do foco ao trocar de tela é o sistema. */
export function useFocusOnArrival(_title: RefObject<View | null>, _isHere = true): { leaveFromHere: () => void } {
  return { leaveFromHere: () => undefined };
}
