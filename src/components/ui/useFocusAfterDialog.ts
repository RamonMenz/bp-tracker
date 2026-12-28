import { useEffect, useRef, type RefObject } from 'react';
import type { View } from 'react-native';

import { focusOnWebIfLost } from './focusOnWeb';

/**
 * Para onde o foco vai quando um diálogo fecha e o botão que o abriu já não existe ou foi desativado. Sem
 * isso, quem usa teclado ou leitor de tela na Web fica sem lugar na página.
 */
export function useFocusAfterDialog(isOpen: boolean): RefObject<View | null> {
  const target = useRef<View>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (wasOpen.current && !isOpen) focusOnWebIfLost(target);
    wasOpen.current = isOpen;
  }, [isOpen]);

  return target;
}
