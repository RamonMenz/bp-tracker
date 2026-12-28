import { Modal, type ModalProps } from 'react-native';

import { useColorScheme } from '@/theme/useColorScheme';

import { useBackCloses } from './useBackCloses';
import { applyWindowTheme } from './window-theme';

interface AppModalProps extends Omit<ModalProps, 'onShow' | 'onRequestClose'> {
  onRequestClose?: () => void;
}

/**
 * `Modal` com a faixa dos botões do Android na cor do tema do app. O diálogo é outra janela, e ao criá-la
 * o React Native às vezes usa o tema do aparelho, que pode não ser o escolhido em Ajustes.
 */
export function AppModal(props: AppModalProps) {
  const scheme = useColorScheme();
  useBackCloses(props.visible === true, props.onRequestClose);

  return <Modal {...props} onShow={() => void applyWindowTheme(scheme === 'dark')} />;
}
