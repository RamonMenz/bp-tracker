import { Modal, type ModalProps } from 'react-native';

import { useColorScheme } from '@/theme/useColorScheme';

import { setNavigationBarTheme } from './navigation-bar';

/**
 * `Modal` com a faixa dos botões do Android na cor do tema do app. O diálogo é outra janela, e ao criá-la
 * o React Native às vezes usa o tema do aparelho, que pode não ser o escolhido em Ajustes.
 */
export function AppModal(props: Omit<ModalProps, 'onShow'>) {
  const scheme = useColorScheme();

  return <Modal {...props} onShow={() => void setNavigationBarTheme(scheme === 'dark')} />;
}
